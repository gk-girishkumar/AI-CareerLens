import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { parseResumeBuffer } from './parser.js';
import { scoreResume, autofillTemplate, autoTailorResume } from './scorer.js';
import { getRecommendedJobs } from './jobs.js';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase
let db = null;
try {
  const serviceAccountPath = path.join(__dirname, 'firebase-service-account.json');
  if (fs.existsSync(serviceAccountPath)) {
    const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));
    const appInstance = initializeApp({
      credential: cert(serviceAccount)
    });
    db = getFirestore(appInstance);
    console.log('Firebase Admin initialized successfully.');
  } else {
    console.warn('Firebase service account key not found at:', serviceAccountPath);
  }
} catch (error) {
  console.error('Error initializing Firebase:', error.message);
}

const app = express();
const PORT = process.env.PORT || 5000;

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

app.use(cors());
app.use(express.json());

// Multer memory storage setup (Vercel serverless friendly)
const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.pdf' || ext === '.docx') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and DOCX files are allowed.'));
    }
  }
});

// Single analyze endpoint
app.post('/api/analyze', upload.single('resume'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded.' });
  }

  const targetRole = req.body.targetRole || 'software engineer';
  const location = req.body.location || 'India';
  const jobDescription = req.body.jobDescription || '';
  const userId = req.body.userId;

  try {
    // Check limit in Firebase for logged in users
    if (userId && db) {
      const docRef = db.collection('users').doc(userId);
      const doc = await docRef.get();
      if (doc.exists) {
        const data = doc.data();
        const currentPlan = data.plan || 'Free';
        const scanCount = data.scanCount || 0;
        
        if (currentPlan !== 'Pro' && scanCount >= 3) {
          return res.status(403).json({ error: 'limit_reached', message: 'Free scan limit reached. Please upgrade to Pro.' });
        }
        
        // Increment scanCount for free users
        if (currentPlan !== 'Pro') {
          await docRef.set({ scanCount: scanCount + 1 }, { merge: true });
        }
      }
    }

    const fileBuffer = req.file.buffer;
    const mimeType = req.file.mimetype;

    // 1. Extract text and layouts
    const { text, formatChecks } = await parseResumeBuffer(fileBuffer, mimeType);

    // 2. Score resume
    const analysis = await scoreResume(text, formatChecks, targetRole, jobDescription);

    // 3. Match jobs
    const matchedJobs = await getRecommendedJobs(text, targetRole, location);

    res.json({
      success: true,
      filename: req.file.originalname,
      analysis,
      jobs: matchedJobs,
      resumeText: text
    });

  } catch (err) {
    console.error('Analysis error:', err);
    res.status(500).json({ error: err.message || 'An error occurred during resume analysis.' });
  }
});

// Endpoint to just fetch jobs (e.g. when updating location filter)
app.post('/api/jobs', async (req, res) => {
  const { resumeText, targetRole, location } = req.body;
  if (!resumeText) {
    return res.status(400).json({ error: 'Missing resume text' });
  }
  try {
    const matchedJobs = await getRecommendedJobs(resumeText, targetRole || 'software engineer', location || 'India');
    res.json({ success: true, jobs: matchedJobs });
  } catch (err) {
    console.error('Job fetch error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch jobs' });
  }
});

app.post('/api/autofill', async (req, res) => {
  const { resumeText, templateContent } = req.body;
  if (!resumeText || !templateContent) {
    return res.status(400).json({ error: 'Missing resumeText or templateContent.' });
  }
  try {
    const filledContent = await autofillTemplate(resumeText, templateContent);
    res.json({ success: true, filledContent });
  } catch (err) {
    console.error('Autofill error:', err);
    res.status(500).json({ error: err.message || 'An error occurred during auto-fill.' });
  }
});

app.post('/api/create-order', async (req, res) => {
  try {
    const options = {
      amount: 49 * 100, // amount in the smallest currency unit (paise for INR)
      currency: "INR",
      receipt: `receipt_order_${Date.now()}`
    };
    const order = await razorpay.orders.create(options);
    res.json({ success: true, order });
  } catch (err) {
    console.error('Error creating Razorpay order:', err);
    res.status(500).json({ error: err.message || 'Error creating Razorpay order' });
  }
});

app.post('/api/verify-payment', async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, userId } = req.body;
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ success: false, message: "Missing required payment fields" });
  }

  const sign = razorpay_order_id + "|" + razorpay_payment_id;
  const expectedSign = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(sign.toString())
    .digest("hex");

  if (razorpay_signature === expectedSign) {
    if (db && userId) {
      try {
        const expiryDate = new Date();
        expiryDate.setMonth(expiryDate.getMonth() + 1);
        await db.collection('users').doc(userId).set({ 
          plan: 'Pro',
          proExpiryDate: expiryDate.toISOString()
        }, { merge: true });
        console.log(`Upgraded user ${userId} to Pro plan in Firebase. Expires: ${expiryDate.toISOString()}`);
      } catch (err) {
        console.error('Error updating plan in Firebase:', err);
      }
    }
    return res.json({ success: true, message: "Payment verified successfully" });
  } else {
    return res.status(400).json({ success: false, message: "Invalid payment signature" });
  }
});

app.get('/api/user-plan', async (req, res) => {
  const { userId } = req.query;
  if (!userId) {
    return res.status(400).json({ error: 'userId is required' });
  }

  if (!db) {
    return res.json({ plan: 'Free', _warning: 'Firebase not connected' });
  }

  try {
    const docRef = db.collection('users').doc(userId);
    const doc = await docRef.get();

    // Always grant Pro to this specific email
    const { email } = req.query;
    const isHardcodedAdmin = email === 'ashu874005@gmail.com';

    if (doc.exists) {
      const data = doc.data();
      let currentPlan = isHardcodedAdmin ? 'Pro' : (data.plan || 'Free');

      // Force downgrade for yadavgirish703@gmail.com if they were saved as Pro
      if (email === 'yadavgirish703@gmail.com' && currentPlan === 'Pro') {
        currentPlan = 'Free';
        await docRef.set({ plan: 'Free', proExpiryDate: null }, { merge: true });
      }

      // Check if Pro plan has expired for non-admins
      if (currentPlan === 'Pro' && !isHardcodedAdmin && data.proExpiryDate) {
        const expiryDate = new Date(data.proExpiryDate);
        if (new Date() > expiryDate) {
          currentPlan = 'Free';
          await docRef.set({ plan: 'Free' }, { merge: true });
        }
      }

      // Update database if they are an admin but not recorded as Pro
      if (isHardcodedAdmin && data.plan !== 'Pro') {
        await docRef.set({ plan: 'Pro' }, { merge: true });
      }

      return res.json({ plan: currentPlan, username: data.username || null, scanCount: data.scanCount || 0 });
    } else {
      const startingPlan = isHardcodedAdmin ? 'Pro' : 'Free';
      await docRef.set({ plan: startingPlan, email: email || '', lastSeen: new Date().toISOString(), scanCount: 0 }, { merge: true });
      return res.json({ plan: startingPlan, username: null, scanCount: 0 });
    }
  } catch (err) {
    console.error('Error fetching user plan:', err);
    return res.status(500).json({ error: 'Error fetching plan from database' });
  }
});

app.post('/api/set-username', async (req, res) => {
  const { userId, username } = req.body;
  if (!userId || !username) {
    return res.status(400).json({ error: 'userId and username are required' });
  }

  if (!db) {
    return res.status(500).json({ error: 'Database not connected' });
  }

  try {
    // Check if username already exists
    const usersRef = db.collection('users');
    const snapshot = await usersRef.where('username', '==', username).get();

    if (!snapshot.empty) {
      // Username exists, generate suggestions
      const randomSuffix1 = Math.floor(100 + Math.random() * 900);
      const randomSuffix2 = Math.floor(10 + Math.random() * 90);
      const suggestions = [
        `${username}${randomSuffix1}`,
        `${username}_${randomSuffix2}`,
        `${username}01`
      ];
      return res.status(409).json({
        error: 'Username already exists',
        suggestions
      });
    }

    // Username is unique, update user doc
    await usersRef.doc(userId).set({ username }, { merge: true });
    return res.json({ success: true, username });
  } catch (error) {
    console.error('Error setting username:', error);
    return res.status(500).json({ error: 'Failed to set username' });
  }
});

app.post('/api/auto-tailor', async (req, res) => {
  try {
    const { resumeText, targetRole, jobDescription } = req.body;

    if (!resumeText) {
      return res.status(400).json({ error: 'Missing resume text' });
    }

    const tailoredResume = await autoTailorResume(resumeText, targetRole, jobDescription);
    res.json({ success: true, tailoredResume });
  } catch (error) {
    console.error('Error auto-tailoring resume:', error);
    res.status(500).json({ error: 'Failed to auto-tailor resume' });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server is running on http://localhost:${PORT}`);
});
