import React, { useMemo, useState, useEffect } from 'react';
import { SignedIn, SignedOut, SignInButton, UserButton, useUser } from '@clerk/clerk-react';
import {
  Menu,
  X,
  ArrowRight,
  Upload,
  FileText,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Briefcase,
  Sparkles,
  Search,
  Star,
  ChevronDown,
  TrendingUp,
  Target,
  BarChart3,
  Brain,
  Award,
  Clock3,
  Mail,
  Globe,
  Zap,
  Download,
  Copy,
  Check,
  History,
  Info,
  Filter,
  Loader2,
  Lock
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const navItems = [
  { label: 'Features', id: 'platform_benefits' },
  { label: 'ATS Scanner', id: 'ats_analysis_dashboard' },
  { label: 'Resume Templates', id: 'ats_templates_gallery' },
  { label: 'Job Matches', id: 'job_recommendation_engine' },
  { label: 'Pricing', id: 'pricing_plans' },
  { label: 'FAQ', id: 'frequently_asked_questions' },
];

const faqData = [
  {
    q: 'How is the ATS score calculated?',
    a: 'The platform analyzes formatting (tables, columns, images), keyword relevance against target roles or job descriptions, readability, section structure, and length to produce a recruiter-friendly ATS compatibility score.',
  },
  {
    q: 'Are my uploaded resumes secure?',
    a: 'Yes. Files are processed in memory and are deleted immediately after analysis. We do not store your files on our servers long-term unless you opt-in to save your history.',
  },
  {
    q: 'What file formats are supported?',
    a: 'You can upload resumes in PDF (.pdf) and Word (.docx) formats with instant parsing.',
  },
  {
    q: 'Can I tailor my resume for a specific job?',
    a: 'Yes! Paste the target job description when uploading your resume, and our engine will perform a direct keyword match and suggest specific modifications.',
  },
];

const TEMPLATES = [
  {
    id: 'fresher-standard',
    name: 'Fresher Minimalist',
    category: 'Fresher/Student',
    description: 'Clean, single-column, no columns/tables. Ideal for students and entry-level applicants.',
    content: `[YOUR NAME]
[Email] | [Phone] | [LinkedIn] | [Location]

PROFESSIONAL SUMMARY
Determined and eager graduate with hands-on experience in software development projects. Proven ability to learn new technologies quickly and work in agile team environments.

EDUCATION
Bachelor of Science in Computer Science | GPA: 3.8/4.0
[Your University] | Graduated: [Year]

TECHNICAL SKILLS
Languages: JavaScript, Python, HTML/CSS, SQL
Frameworks & Tools: React, Node.js, Git, REST APIs, Agile

PROJECTS
Personal Portfolio & Dashboard
- Developed a high-performance web app dashboard utilizing React and Node.js.
- Integrated REST APIs to display real-time analytics data, reducing load times by 20%.
- Implemented user auth and clean styling using vanilla CSS.

ADDITIONAL EXPERIENCE
Technical Intern - [Company Name] | [Year]
- Assisted in designing frontend components using React.
- Wrote clean code, collaborated with senior developers, and participated in daily standups.`
  },
  {
    id: 'experienced-classic',
    name: 'Experienced Professional',
    category: 'Experienced',
    description: 'Highly structured layout focusing on professional impact, quantification, and metrics.',
    content: `[YOUR NAME]
[Email] | [Phone] | [LinkedIn] | [Location]

PROFESSIONAL SUMMARY
Results-driven Software Engineer with 5+ years of experience designing and scaling web applications. Expert in React, Node.js, and cloud architectures. Proven track record of improving delivery timelines and optimizing database performance.

EXPERIENCE
Senior Software Engineer | [Company Name] | [Year] - Present
- Led a team of 4 developers to build a modern SaaS application using React and Node.js.
- Managed 12+ client projects simultaneously, improving delivery timelines by 28%.
- Optimized database queries, increasing data retrieval speed by 35% and reducing server load.

Software Developer | [Company Name] | [Year] - [Year]
- Implemented responsive frontend UI components using React and TypeScript.
- Automated CI/CD deployment pipelines, decreasing deployment errors by 40%.
- Spearheaded the migration of legacy APIs to RESTful services.

EDUCATION
Master of Science in Software Engineering
[Your University] | Graduated: [Year]

TECHNICAL SKILLS
Languages: JavaScript, TypeScript, Python, Java, SQL
Tools & Platforms: AWS, Docker, Git, CI/CD, Agile, Scrum`
  }
];

function scrollToSection(e, id) {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

function SectionTitle({ eyebrow, title, subtitle }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <div className="mb-4 inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-4 py-1 text-sm font-semibold text-[#2563EB]">
        {eyebrow}
      </div>
      <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] md:text-5xl">
        {title}
      </h2>
      <p className="mt-5 text-lg leading-8 text-slate-600">
        {subtitle}
      </p>
    </div>
  );
}

export default function App() {
  const { user, isLoaded } = useUser();
  const [file, setFile] = useState(null);
  const [resumeText, setResumeText] = useState(null);
  const [targetRole, setTargetRole] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [historyList, setHistoryList] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [tailorJob, setTailorJob] = useState(null);
  const [activeTab, setActiveTab] = useState('insights'); // insights, jobs, templates
  const [filterJobType, setFilterJobType] = useState('All'); // All, Remote, Hybrid, Onsite
  const [filterLocation, setFilterLocation] = useState('');
  const [isFetchingJobs, setIsFetchingJobs] = useState(false);
  const [userPlan, setUserPlan] = useState('Free'); // 'Free' or 'Pro'
  const [scanCount, setScanCount] = useState(0);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeMessage, setUpgradeMessage] = useState("");
  const [isTailoring, setIsTailoring] = useState(false);
  const [tailoredResumeText, setTailoredResumeText] = useState('');
  const [showTailorModal, setShowTailorModal] = useState(false);
  const [copiedTailored, setCopiedTailored] = useState(false);

  // Username feature states
  const [username, setUsername] = useState(null);
  const [showUsernameModal, setShowUsernameModal] = useState(false);
  const [usernameInput, setUsernameInput] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [usernameSuggestions, setUsernameSuggestions] = useState([]);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);

  // Check subscription from Firebase on load/login
  useEffect(() => {
    async function fetchUserPlan() {
      if (user?.id) {
        try {
          const email = user.primaryEmailAddress?.emailAddress || '';
          const res = await fetch(`${API_BASE}/api/user-plan?userId=${user.id}&email=${encodeURIComponent(email)}`);
          if (res.ok) {
            const data = await res.json();
            setUserPlan(data.plan || 'Free');
            setScanCount(data.scanCount || 0);
            if (data.username) {
              setUsername(data.username);
            } else {
              setShowUsernameModal(true);
            }
          }
        } catch (err) {
          console.error("Failed to fetch user plan from Firebase:", err);
          // Fallback to local storage if API fails temporarily
          const localPlan = localStorage.getItem(`ats_plan_${user.id}`);
          if (localPlan) setUserPlan(localPlan);
        }
      } else {
        setUserPlan('Free');
      }
    }
    fetchUserPlan();
  }, [user]);

  const handleSetUsername = async (selectedUsername) => {
    const nameToSet = typeof selectedUsername === 'string' ? selectedUsername : usernameInput;
    if (!nameToSet.trim()) {
      setUsernameError("Username cannot be empty");
      return;
    }
    
    setIsCheckingUsername(true);
    setUsernameError("");
    setUsernameSuggestions([]);

    try {
      const res = await fetch(`${API_BASE}/api/set-username`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, username: nameToSet.trim() })
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setUsername(data.username);
        setShowUsernameModal(false);
      } else if (res.status === 409) {
        setUsernameError(data.error || "Username already exists");
        setUsernameSuggestions(data.suggestions || []);
      } else {
        setUsernameError(data.error || "Failed to set username");
      }
    } catch (err) {
      console.error(err);
      setUsernameError("Network error. Please try again.");
    } finally {
      setIsCheckingUsername(false);
    }
  };

  const triggerUpgrade = (message) => {
    setUpgradeMessage(message);
    setShowUpgradeModal(true);
  };

  const loadingMessages = [
    'Extracting text and structure...',
    'Checking formatting & parsing compatibility...',
    'Scanning for keyword alignment...',
    'Compiling improvement suggestions...'
  ];

  // Load history from localStorage
  useEffect(() => {
    if (!isLoaded) return;
    const historyKey = user ? `ats_history_${user.id}` : 'ats_history_guest';
    const planKey = user ? `ats_plan_${user.id}` : null;

    if (planKey) {
      setUserPlan(localStorage.getItem(planKey) || 'Free');
    } else {
      setUserPlan('Free');
    }

    const saved = localStorage.getItem(historyKey);
    if (saved) {
      try {
        setHistoryList(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    } else {
      setHistoryList([]);
    }
  }, [user, isLoaded]);

  // Update loading step
  useEffect(() => {
    let interval;
    if (loading) {
      interval = setInterval(() => {
        setLoadingStep(prev => (prev < 3 ? prev + 1 : prev));
      }, 1500);
    } else {
      setLoadingStep(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleFileUpload = (e) => {
    const uploadedFile = e.target.files[0];
    if (uploadedFile) {
      if (uploadedFile.size > 5 * 1024 * 1024) {
        alert('File size exceeds 5MB limit.');
        return;
      }
      setFile(uploadedFile);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const uploadedFile = e.dataTransfer.files[0];
    if (uploadedFile) {
      if (uploadedFile.size > 5 * 1024 * 1024) {
        alert('File size exceeds 5MB limit.');
        return;
      }
      const ext = uploadedFile.name.split('.').pop().toLowerCase();
      if (ext !== 'pdf' && ext !== 'docx') {
        alert('Only PDF and DOCX files are allowed.');
        return;
      }
      setFile(uploadedFile);
    }
  };

  const startAnalysis = async () => {
    if (!file) {
      alert('Please upload a resume first.');
      return;
    }
    if (!targetRole || targetRole.trim() === '') {
      alert('Please enter a target job title before analyzing.');
      return;
    }
    if (userPlan !== 'Pro') {
      if (user && scanCount >= 3) {
        triggerUpgrade("You've used your 3 free scans. Upgrade to Pro for unlimited ATS analyses and advanced keyword suggestions!");
        return;
      } else if (!user && historyList.length >= 3) {
        triggerUpgrade("You've used your free scans as a guest. Please create an account or upgrade to Pro to continue!");
        return;
      }
    }
    setLoading(true);
    setAnalysisResult(null);

    const formData = new FormData();
    formData.append('resume', file);
    formData.append('targetRole', targetRole);
    formData.append('jobDescription', jobDescription);
    if (user) {
      formData.append('userId', user.id);
    }

    try {
      const response = await fetch(`${API_BASE}/api/analyze`, {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 403 && data.error === 'limit_reached') {
          triggerUpgrade(data.message);
          return;
        }
        throw new Error('Analysis failed');
      }

      setAnalysisResult(data);
      setResumeText(data.resumeText);
      
      if (user && userPlan !== 'Pro') {
        setScanCount(prev => prev + 1);
      }
      
      // Save to history
      const newHistoryItem = {
        id: Date.now(),
        filename: data.filename,
        score: data.analysis.overallScore,
        role: targetRole,
        date: new Date().toLocaleDateString()
      };
      const updatedHistory = [newHistoryItem, ...historyList].slice(0, 5); // limit to 5
      setHistoryList(updatedHistory);
      
      const historyKey = user ? `ats_history_${user.id}` : 'ats_history_guest';
      localStorage.setItem(historyKey, JSON.stringify(updatedHistory));

      // Scroll to results
      setTimeout(() => {
        document.getElementById('ats_analysis_dashboard')?.scrollIntoView({ behavior: 'smooth' });
      }, 500);

    } catch (err) {
      alert('Error analyzing resume. Please ensure the backend is running on port 5000.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadTemplate = (template) => {
    if (userPlan !== 'Pro') {
      triggerUpgrade("Downloading ATS-safe templates is a Pro feature. Upgrade now to unlock all templates!");
      return;
    }
    const element = document.createElement("a");
    const file = new Blob([template.content], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `${template.id}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleCopyTemplate = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedTemplate(true);
    setTimeout(() => setCopiedTemplate(false), 2000);
  };

  const handleAutofillTemplate = async (template) => {
    if (userPlan !== 'Pro') {
      triggerUpgrade("AI Auto-fill is a Pro feature. Upgrade to instantly format your resume!");
      return;
    }
    if (!analysisResult || !resumeText) {
      alert('Please scan your resume first to auto-fill templates.');
      return;
    }
    
    setSelectedTemplate({
      ...template,
      filledContent: 'Auto-filling using AI... Please wait...'
    });

    try {
      const response = await fetch(`${API_BASE}/api/autofill`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          resumeText,
          templateContent: template.content
        })
      });
      
      if (!response.ok) throw new Error('Autofill failed');
      const data = await response.json();
      
      setSelectedTemplate({
        ...template,
        filledContent: data.filledContent
      });
    } catch (err) {
      alert('Error during auto-fill.');
      setSelectedTemplate(template);
    }
  };

  const triggerTailorScoring = (job) => {
    if (userPlan !== 'Pro') {
      triggerUpgrade("Simulated Job Match Scoring is a Pro feature. Upgrade to unlock this and see how you match up!");
      return;
    }
    setTailorJob(job);
    setJobDescription(job.description);
    setTargetRole(job.category);
    // Scroll back to scanner area
    document.getElementById('hero_resume_scanner')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAutoTailor = async (job) => {
    if (userPlan !== 'Pro') {
      triggerUpgrade("AI Auto-Tailor is a Pro feature. Upgrade to instantly rewrite your resume for this job!");
      return;
    }

    if (!analysisResult?.parsedText) {
      alert("Please upload and scan a resume first!");
      return;
    }

    setIsTailoring(true);
    try {
      const response = await fetch(`${API_BASE}/api/auto-tailor`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          resumeText: analysisResult.parsedText,
          targetRole: job.title,
          jobDescription: job.description
        }),
      });

      const data = await response.json();
      if (data.success) {
        setTailoredResumeText(data.tailoredResume);
        setShowTailorModal(true);
      } else {
        alert("Failed to auto-tailor resume: " + data.error);
      }
    } catch (error) {
      console.error("Error tailoring:", error);
      alert("An error occurred while generating the tailored resume.");
    } finally {
      setIsTailoring(false);
    }
  };

  const handleCopyTailored = () => {
    navigator.clipboard.writeText(tailoredResumeText);
    setCopiedTailored(true);
    setTimeout(() => setCopiedTailored(false), 2000);
  };

  const filteredJobs = useMemo(() => {
    if (!analysisResult || !analysisResult.jobs) return [];
    let jobs = analysisResult.jobs;
    if (filterJobType !== 'All') {
      jobs = jobs.filter(j => j.type === filterJobType);
    }
    return jobs;
  }, [analysisResult, filterJobType]);

  const handleUpdateLocation = async () => {
    if (!analysisResult || !resumeText) return;
    setIsFetchingJobs(true);
    try {
      const response = await fetch(`${API_BASE}/api/jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeText,
          targetRole,
          location: filterLocation
        })
      });
      const data = await response.json();
      if (data.success) {
        setAnalysisResult(prev => ({ ...prev, jobs: data.jobs }));
      } else {
        alert('Failed to fetch jobs for the selected location.');
      }
    } catch (err) {
      console.error(err);
      alert('Error fetching jobs.');
    } finally {
      setIsFetchingJobs(false);
    }
  };

  const handlePayment = async () => {
    if (!user) {
      alert('Please login first to purchase the Pro plan.');
      return;
    }
    
    try {
      const response = await fetch(`${API_BASE}/api/create-order`, { method: 'POST' });
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to create order');
      }

      const options = {
        key: 'rzp_live_TE9oUS9WVQKMwJ',
        amount: data.order.amount,
        currency: "INR",
        name: "AI CareerLens",
        description: "Pro Plan Subscription",
        order_id: data.order.id,
        handler: async function (response) {
          try {
            const verifyRes = await fetch(`${API_BASE}/api/verify-payment`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ ...response, userId: user.id })
            });
            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              localStorage.setItem(`ats_plan_${user.id}`, 'Pro');
              setUserPlan('Pro');
              alert('Payment successful! Welcome to the Pro Plan.');
            } else {
              alert('Payment verification failed.');
            }
          } catch (err) {
            console.error(err);
            alert('Error verifying payment.');
          }
        },
        prefill: {
          name: user.fullName || "User",
          email: user.primaryEmailAddress?.emailAddress || "",
        },
        theme: {
          color: "#2563EB"
        }
      };
      
      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (response){
        alert(response.error.description);
      });
      rzp.open();
    } catch (err) {
      console.error(err);
      alert('Error initiating payment.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans text-[#111827] antialiased">
      {/* Navbar */}
      <header
        id="main_navigation"
        className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="AI CareerLens Logo" className="h-10 w-10 rounded-xl shadow-md object-cover" />
            <div>
              <h1 className="text-lg font-bold text-[#0F172A]">
                AI CareerLens
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                AI-powered resume optimization
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-8 lg:flex">
            {navItems.filter(item => userPlan !== 'Pro' || item.id !== 'pricing_plans').map((item, index) => (
              <a
                key={index}
                href={`#${item.id}`}
                onClick={(e) => scrollToSection(e, item.id)}
                className="text-sm font-semibold text-slate-600 transition-all duration-200 hover:text-[#2563EB]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-4 lg:flex">
            <SignedOut>
              <SignInButton mode="modal">
                <button className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-200 hover:scale-[1.02] hover:border-slate-300 hover:shadow-md active:scale-[0.98]">
                  Login
                </button>
              </SignInButton>
            </SignedOut>
            <SignedIn>
              <UserButton appearance={{ elements: { userButtonAvatarBox: "h-10 w-10" } }}>
                <UserButton.MenuItems>
                  <UserButton.Action label={`Plan: ${userPlan}`} labelIcon={<Award size={16} />} onClick={() => {}} />
                  {userPlan !== 'Pro' && (
                    <UserButton.Action label="Upgrade to Pro" labelIcon={<Zap size={16} />} onClick={handlePayment} />
                  )}
                </UserButton.MenuItems>
              </UserButton>
            </SignedIn>
            <button
              onClick={(e) => scrollToSection(e, 'hero_resume_scanner')}
              className="group flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition-all duration-200 hover:scale-[1.02] hover:bg-blue-700 hover:shadow-xl active:scale-[0.98]"
            >
              Analyze Resume
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-lg border border-slate-200 p-2 lg:hidden text-slate-700 hover:bg-slate-50"
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-6 py-6 lg:hidden animate-fade-in">
            <div className="flex flex-col gap-5">
              {navItems.filter(item => userPlan !== 'Pro' || item.id !== 'pricing_plans').map((item, index) => (
                <a
                  key={index}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    scrollToSection(e, item.id);
                    setMobileMenuOpen(false);
                  }}
                  className="text-base font-semibold text-slate-700 hover:text-[#2563EB]"
                >
                  {item.label}
                </a>
              ))}
              <div className="flex flex-col gap-3 mt-4 pt-4 border-t border-slate-100">
                <SignedOut>
                  <SignInButton mode="modal">
                    <button className="rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-700 w-full">
                      Login
                    </button>
                  </SignInButton>
                </SignedOut>
                <SignedIn>
                  <div className="flex justify-center py-2">
                    <UserButton appearance={{ elements: { userButtonAvatarBox: "h-10 w-10" } }}>
                      <UserButton.MenuItems>
                        <UserButton.Action label={`Plan: ${userPlan}`} labelIcon={<Award size={16} />} onClick={() => {}} />
                        {userPlan !== 'Pro' && (
                          <UserButton.Action label="Upgrade to Pro" labelIcon={<Zap size={16} />} onClick={handlePayment} />
                        )}
                      </UserButton.MenuItems>
                    </UserButton>
                  </div>
                </SignedIn>
                <button
                  onClick={(e) => {
                    scrollToSection(e, 'hero_resume_scanner');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-center rounded-xl bg-[#2563EB] py-3 text-sm font-semibold text-white shadow-md shadow-blue-500/20"
                >
                  Analyze Resume
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* Hero & Scanner Section */}
        <section
          id="hero_resume_scanner"
          className="relative overflow-hidden bg-[#F8FAFC] py-20 border-b border-slate-200/50"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 via-white to-teal-50/50" />
          <div className="relative mx-auto grid max-w-7xl gap-16 px-6 lg:grid-cols-2 lg:items-center">
            {/* Left Info Column */}
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-[#2563EB] shadow-sm">
                <Sparkles className="h-4 w-4" />
                Next-Gen ATS Parser
              </div>

              <h1 className="text-4xl font-black leading-tight text-[#0F172A] sm:text-5xl md:text-6xl tracking-tight">
                Scan Your Resume Against Real ATS Rules
              </h1>

              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-600">
                Upload your PDF or DOCX resume to analyze keywords, formatting compatibility, structure, and length. Get matched instantly with optimized roles.
              </p>

              {/* Targets inputs */}
              <div className="mt-8 space-y-4 max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-2">Target Job Title <span className="text-red-500">*</span></label>
                  <select 
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 bg-slate-50 font-medium focus:border-blue-500 focus:outline-none"
                  >
                    <option value="" disabled>Select Target Job Title</option>
                    <option value="software engineer">Software Engineer</option>
                    <option value="ca - chartered accountant">CA - Chartered Accountant</option>
                    <option value="product manager">Product Manager</option>
                    <option value="data analyst">Data Analyst</option>
                    <option value="ux designer">UX Designer</option>
                    <option value="marketing manager">Marketing Manager</option>
                    <option value="devops engineer">DevOps Engineer</option>
                    <option value="qa engineer">QA Engineer</option>
                    <option value="business analyst">Business Analyst</option>
                    <option value="cyber security analyst">Cyber Security Analyst</option>
                    <option value="hr manager">HR Manager</option>
                    <option value="financial analyst">Financial Analyst</option>
                    <option value="sales executive">Sales Executive</option>
                    <option value="content writer">Content Writer</option>
                    <option value="system administrator">System Administrator</option>
                    <option value="project manager">Project Manager</option>
                    <option value="customer success manager">Customer Success Manager</option>
                    <option value="database administrator">Database Administrator</option>
                    <option value="data scientist">Data Scientist</option>
                    <option value="cloud architect">Cloud Architect</option>
                    <option value="operations manager">Operations Manager</option>
                    <option value="recruiting coordinator">Recruiting Coordinator</option>
                    <option value="technical support engineer">Technical Support Engineer</option>
                    <option value="web developer">Web Developer</option>
                    <option value="registered nurse">Registered Nurse</option>
                    <option value="medical assistant">Medical Assistant</option>
                    <option value="pharmacist">Pharmacist</option>
                    <option value="healthcare administrator">Healthcare Administrator</option>
                    <option value="physical therapist">Physical Therapist</option>
                    <option value="medical technologist">Medical Technologist</option>
                    <option value="physician assistant">Physician Assistant</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-2">
                    Paste Job Description <span className="text-slate-400 font-normal">(Optional, for precise keyword matches)</span>
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Paste the target job description here..."
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 bg-slate-50 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none text-sm"
                  />
                  {tailorJob && (
                    <div className="mt-2 flex items-center justify-between text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg border border-blue-100">
                      <span>Tailoring for <strong>{tailorJob.company} - {tailorJob.title}</strong></span>
                      <button onClick={() => { setTailorJob(null); setJobDescription(''); }} className="font-bold underline">Cancel</button>
                    </div>
                  )}
                </div>
              </div>

              {/* History List */}
              {historyList.length > 0 && (
                <div className="mt-6">
                  <h4 className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-3">
                    <History className="h-4 w-4 text-slate-400" />
                    Recent Scans
                  </h4>
                  <div className="flex flex-wrap gap-3">
                    {historyList.map((item) => (
                      <div key={item.id} className="flex items-center gap-2 bg-white border border-slate-200 rounded-full px-3.5 py-1.5 text-xs shadow-sm">
                        <span className="font-bold text-[#0F172A]">{item.score}%</span>
                        <span className="text-slate-500 max-w-[120px] truncate">{item.filename}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Scanner/Upload Column */}
            <div className="relative">
              <div className="absolute -top-10 -right-10 h-52 w-52 rounded-full bg-blue-200/50 blur-3xl" />
              <div className="relative rounded-[32px] border border-white bg-white/90 p-6 shadow-2xl backdrop-blur-xl">
                <div 
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  className="rounded-3xl border-2 border-dashed border-blue-200 bg-blue-50/40 p-8 text-center transition-all duration-200 hover:bg-blue-50/70 cursor-pointer"
                  onClick={() => document.getElementById('file_input').click()}
                >
                  <input
                    type="file"
                    id="file_input"
                    className="hidden"
                    accept=".pdf,.docx"
                    onChange={handleFileUpload}
                  />

                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#2563EB] text-white shadow-lg shadow-blue-500/20">
                    <Upload className="h-8 w-8 animate-pulse" />
                  </div>

                  <h3 className="text-xl font-bold text-[#0F172A]">
                    {file ? 'Change Resume File' : 'Drag & Drop Resume'}
                  </h3>

                  <p className="mt-2 text-sm text-slate-500 font-medium">
                    Supported formats: PDF, DOCX (Max 5MB)
                  </p>

                  {file && (
                    <div className="mt-5 rounded-2xl bg-white p-4 shadow-sm border border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-3 text-left">
                        <FileText className="h-5 w-5 text-[#2563EB]" />
                        <div className="max-w-[180px] sm:max-w-[220px]">
                          <p className="font-semibold text-slate-700 truncate text-sm">
                            {file.name}
                          </p>
                          <p className="text-xs text-slate-400">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-green-50 border border-green-200 px-3 py-1 text-xs font-bold text-green-700">
                        Ready
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex flex-col gap-3">
                  <button
                    disabled={!file || loading}
                    onClick={startAnalysis}
                    className={`group flex items-center justify-center gap-2 rounded-2xl px-5 py-4 font-bold text-white shadow-lg transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] ${
                      !file || loading 
                        ? 'bg-slate-300 shadow-none cursor-not-allowed' 
                        : 'bg-[#2563EB] hover:bg-blue-700 shadow-blue-500/30'
                    }`}
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Analyzing Resume...
                      </span>
                    ) : (
                      <>
                        Analyze My Resume
                        <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" />
                      </>
                    )}
                  </button>
                </div>

                {loading && (
                  <div className="mt-4 p-4 rounded-2xl bg-blue-50 border border-blue-100 flex items-start gap-3">
                    <Info className="h-5 w-5 text-[#2563EB] shrink-0 mt-0.5 animate-bounce" />
                    <div>
                      <p className="text-sm font-bold text-blue-800">
                        {loadingMessages[loadingStep]}
                      </p>
                      <p className="text-xs text-blue-600 mt-1">
                        Our engine is checking parsing tags, margins, and headers.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Analysis Results Section */}
        {analysisResult && (
          <section id="ats_analysis_dashboard" className="bg-white py-24 scroll-mt-20">
            <div className="mx-auto max-w-7xl px-6">
              <SectionTitle
                eyebrow="Analysis Results"
                title="ATS Score & Compatibility Breakdown"
                subtitle="Verify compatibility with top enterprise filters and target roles."
              />

              {/* Dashboard Content */}
              <div className="mt-16 grid gap-8 lg:grid-cols-3">
                {/* Score Rings and Info */}
                <div className="rounded-3xl border border-slate-200 bg-slate-50 p-8 flex flex-col items-center justify-center text-center">
                  <h3 className="text-2xl font-bold text-[#0F172A] mb-6">Overall Compatibility</h3>
                  
                  {/* Gauge */}
                  <div className="relative flex items-center justify-center h-48 w-48 mb-6">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        stroke="#e2e8f0"
                        strokeWidth="8"
                        fill="transparent"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        stroke={
                          (analysisResult?.analysis?.overallScore ?? 0) >= 75 
                            ? '#14B8A6' 
                            : (analysisResult?.analysis?.overallScore ?? 0) >= 50 
                            ? '#F59E0B' 
                            : '#EF4444'
                        }
                        strokeWidth="8"
                        fill="transparent"
                        strokeDasharray={251.2}
                        strokeDashoffset={251.2 - (251.2 * (analysisResult?.analysis?.overallScore ?? 0)) / 100}
                        className="transition-all duration-1000 ease-out"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center">
                      <span className="text-5xl font-black text-[#0F172A]">
                        {analysisResult?.analysis?.overallScore ?? 0}%
                      </span>
                      <span className="text-xs uppercase tracking-wider font-bold text-slate-500 mt-1">
                        ATS Score
                      </span>
                    </div>
                  </div>

                  <div className={`rounded-xl px-4 py-2 border font-bold text-sm ${
                    (analysisResult?.analysis?.overallScore ?? 0) >= 75
                      ? 'bg-teal-50 border-teal-200 text-teal-700'
                      : (analysisResult?.analysis?.overallScore ?? 0) >= 50
                      ? 'bg-amber-50 border-amber-200 text-amber-700'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}>
                    {(analysisResult?.analysis?.overallScore ?? 0) >= 75
                      ? 'Good to Apply!'
                      : (analysisResult?.analysis?.overallScore ?? 0) >= 50
                      ? 'Needs Minor Refinement'
                      : 'High Risk of Filter Failure'}
                  </div>
                </div>

                {/* Sub-scores */}
                <div className="rounded-3xl bg-[#0F172A] p-8 text-white lg:col-span-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-2xl font-bold">Resume Breakdown</h3>
                      <p className="mt-2 text-slate-300 text-sm">
                        Weights applied: Keyword match (25%), Parsing (25%), Structure (15%), Formatting (15%).
                      </p>
                    </div>
                    <BarChart3 className="h-10 w-10 text-[#14B8A6]" />
                  </div>

                  <div className="mt-8 space-y-6">
                    {(analysisResult?.analysis?.breakdown || []).map((item, index) => (
                      <div key={index}>
                        <div className="mb-2 flex justify-between text-sm font-semibold">
                          <span>{item.name}</span>
                          <span>{item.value}%</span>
                        </div>
                        <div className="h-3.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#14B8A6] transition-all duration-1000"
                            style={{ width: `${item.value}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Overall compatibility', value: analysisResult?.analysis?.metrics?.atsScore ?? '0%', icon: Target },
                  { label: 'Parsing score', value: analysisResult?.analysis?.metrics?.parsingAccuracy ?? '0%', icon: ShieldCheck },
                  { label: 'Keyword match', value: analysisResult?.analysis?.metrics?.keywordOptimization ?? '0%', icon: Search },
                  { label: 'Recruiter readiness', value: analysisResult?.analysis?.metrics?.recruiterReadiness ?? 'Needs Work', icon: Award },
                ].map((metric, index) => {
                  const Icon = metric.icon;
                  return (
                    <div key={index} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] mb-4">
                        <Icon className="h-6 w-6" />
                      </div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{metric.label}</p>
                      <h4 className="mt-2 text-2xl font-black text-[#0F172A]">{metric.value}</h4>
                    </div>
                  );
                })}
              </div>

              {/* Navigation Tabs for Details */}
              <div className="mt-16 border-b border-slate-200">
                <div className="flex gap-8">
                  {[
                    { id: 'insights', label: 'Strengths & Edits' },
                    { id: 'templates', label: 'ATS-Safe Templates' },
                    { id: 'jobs', label: 'Job Matches' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`pb-4 text-lg font-bold border-b-2 transition-all duration-200 ${
                        activeTab === tab.id
                          ? 'border-[#2563EB] text-[#2563EB]'
                          : 'border-transparent text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tab: Insights */}
              {activeTab === 'insights' && (
                <div className="mt-10 animate-fade-in">
                  {/* Fresher Specific Rule Callout */}
                  {analysisResult?.analysis?.isFresher && (
                    <div className="mb-10 rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 p-6 text-white shadow-md">
                      <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 text-white shadow-sm shrink-0">
                          <Award className="h-6 w-6" />
                        </div>
                        <div>
                          <h4 className="text-lg font-bold">Entry-Level Resume Guidance</h4>
                          <p className="mt-2 text-sm text-blue-100 leading-relaxed max-w-3xl">
                            Our engine detected a fresher or student profile. Recruiters spend an average of 6 seconds per resume; entry-level resumes exceeding <strong>1 page</strong> are heavily penalized. Stick to single-column, table-free design and prioritize coursework, internships, and key projects over fluff.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Strengths and Weaknesses checklist */}
                  <div className="grid gap-8 md:grid-cols-2">
                    {/* Strengths */}
                    <div className="rounded-3xl border border-slate-200 p-8 bg-slate-50/50">
                      <h4 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                        <CheckCircle2 className="h-6 w-6 text-[#14B8A6]" />
                        Key Strengths ({(analysisResult?.analysis?.strengths || []).length})
                      </h4>
                      <div className="space-y-4">
                        {(analysisResult?.analysis?.strengths || []).map((str, idx) => (
                          <div key={idx} className="flex items-start gap-3 bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                            <span className="text-green-500 text-lg">✓</span>
                            <p className="text-sm font-semibold text-slate-700">{str}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Weaknesses */}
                    <div className="rounded-3xl border border-slate-200 p-8 bg-slate-50/50">
                      <h4 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
                        <AlertTriangle className="h-6 w-6 text-amber-500" />
                        Refinement Areas ({(analysisResult?.analysis?.weaknesses || []).length})
                      </h4>
                      <div className="space-y-4">
                        {(analysisResult?.analysis?.weaknesses || []).map((weak, idx) => (
                          <div key={idx} className="flex items-start gap-3 bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
                            <span className="text-amber-500 text-lg">!</span>
                            <p className="text-sm font-semibold text-slate-700">{weak}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Missing Keywords & Actions */}
                  <div className="mt-10 grid gap-8 lg:grid-cols-3">
                    {/* Missing keywords list */}
                    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-8">
                      <h3 className="text-xl font-bold text-[#0F172A] mb-4">Missing Keywords</h3>
                      <p className="text-slate-500 text-xs mb-6">
                        Add these specific terms to improve relevance for {targetRole} roles.
                      </p>
                      <div className="flex flex-wrap gap-2.5">
                        {(analysisResult?.analysis?.missingKeywords || []).length > 0 ? (
                          (analysisResult?.analysis?.missingKeywords || []).map((tag, index) => (
                            <span
                              key={index}
                              className="rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1.5 text-xs font-semibold text-orange-700"
                            >
                              {tag}
                            </span>
                          ))
                        ) : (
                          <span className="text-sm text-slate-500 font-medium">None! Your resume is highly optimized for keywords.</span>
                        )}
                      </div>
                    </div>

                    {/* Actionable suggestions */}
                    <div className="lg:col-span-2 rounded-3xl border border-slate-200 p-8 bg-white relative overflow-hidden">
                      <h3 className="text-xl font-bold text-[#0F172A] mb-6">Actionable Suggestions</h3>
                      
                      {userPlan === 'Pro' ? (
                        <div className="space-y-4">
                          {(analysisResult?.analysis?.suggestions || []).map((sug, index) => (
                            <div key={index} className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                              <span className="bg-[#2563EB] text-white px-2.5 py-1 rounded-lg text-xs font-bold shrink-0">
                                {sug.category}
                              </span>
                              <p className="text-sm font-semibold text-slate-700">{sug.text}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-10 flex flex-col items-center justify-center p-6 text-center">
                          <Zap className="h-10 w-10 text-amber-500 mb-4" />
                          <h4 className="text-lg font-bold text-slate-900 mb-2">Advanced Optimization is a Pro Feature</h4>
                          <p className="text-sm text-slate-600 mb-6 max-w-sm">Unlock personalized, actionable suggestions to beat the ATS algorithms and land more interviews.</p>
                          <button onClick={handlePayment} className="bg-amber-500 hover:bg-amber-600 text-white font-bold py-2 px-6 rounded-xl shadow-lg transition-all">
                            Upgrade to Pro
                          </button>
                        </div>
                      )}
                      
                      {/* Fake blurred content for Free users to see behind the overlay */}
                      {userPlan !== 'Pro' && (
                        <div className="space-y-4 blur-sm opacity-50 select-none">
                          {[1, 2, 3].map((_, index) => (
                            <div key={index} className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                              <span className="bg-slate-300 text-transparent px-2.5 py-1 rounded-lg text-xs font-bold shrink-0">Category</span>
                              <p className="text-sm font-semibold text-slate-400">This is a placeholder suggestion that is blurred out for free users. Upgrade to see the real suggestions tailored to your resume.</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* AI Rewrite Module */}
                  <div className="mt-10 rounded-3xl border border-slate-200 bg-slate-50 p-8 relative overflow-hidden">
                    <div className="flex items-center gap-3 mb-6">
                      <Brain className="h-8 w-8 text-[#2563EB]" />
                      <h3 className="text-2xl font-bold text-slate-900">AI Bullet Point Reformatter</h3>
                    </div>
                    <p className="text-slate-600 text-sm mb-6 max-w-2xl leading-relaxed">
                      ATS parsers scan for quantifiable achievements. Contrast the weak phrasing below against optimized, metrics-focused bullet points:
                    </p>

                    {userPlan === 'Pro' ? (
                      <div className="grid gap-6 md:grid-cols-3">
                        {(analysisResult?.analysis?.aiBullets || []).map((bullet, idx) => (
                          <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                            <span className="text-xs font-bold text-red-500 uppercase tracking-widest block mb-2">Before (Passive)</span>
                            <p className="text-sm text-slate-600 italic mb-4">“{bullet.before}”</p>
                            
                            <span className="text-xs font-bold text-teal-600 uppercase tracking-widest block mb-2">After (Quantified)</span>
                            <p className="text-sm font-semibold text-slate-800">“{bullet.after}”</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-4">
                        <div className="absolute inset-0 bg-slate-50/60 backdrop-blur-sm z-10 flex flex-col items-center justify-center p-6 text-center">
                          <Brain className="h-12 w-12 text-[#2563EB] mb-4" />
                          <h4 className="text-xl font-bold text-slate-900 mb-2">AI Rewrites are a Pro Feature</h4>
                          <p className="text-sm text-slate-600 mb-6 max-w-md">Let our AI automatically re-write your bullet points to be highly quantifiable and tailored to the job description.</p>
                          <button onClick={handlePayment} className="bg-[#2563EB] hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-xl shadow-lg transition-all">
                            Unlock AI Rewriter
                          </button>
                        </div>
                        
                        <div className="grid gap-6 md:grid-cols-3 blur-md opacity-40 select-none">
                          {[1, 2, 3].map((_, idx) => (
                            <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2">Before</span>
                              <p className="text-sm text-slate-400 italic mb-4">“Developed an application used by many people.”</p>
                              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-2">After</span>
                              <p className="text-sm font-semibold text-slate-400">“Engineered a high-performance web app scaling to 10k+ DAU, improving retention by 15%.”</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Tab: Templates */}
              {activeTab === 'templates' && (
                <div className="mt-10 animate-fade-in">
                  <div className="grid gap-6 md:grid-cols-2">
                    {TEMPLATES.map((tpl) => (
                      <div key={tpl.id} className="border border-slate-200 rounded-3xl p-6 bg-white shadow-sm flex flex-col justify-between">
                        <div>
                          <div className="inline-block bg-blue-50 text-[#2563EB] font-bold text-xs px-3 py-1 rounded-full mb-3">
                            {tpl.category}
                          </div>
                          <h4 className="text-xl font-bold text-slate-900">{tpl.name}</h4>
                          <p className="text-slate-600 text-sm mt-2">{tpl.description}</p>
                          
                          {/* Code preview block */}
                          <div className="mt-4 bg-slate-50 border border-slate-100 rounded-xl p-4 h-48 overflow-y-auto text-left text-xs font-mono text-slate-700 whitespace-pre-wrap">
                            {tpl.content}
                          </div>
                        </div>

                        <div className="mt-6 flex flex-wrap gap-3">
                          <button
                            onClick={() => handleAutofillTemplate(tpl)}
                            className="flex-1 min-w-[120px] bg-[#2563EB] hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-xl text-sm transition-all"
                          >
                            Auto-fill with My Data
                          </button>
                          <button
                            onClick={() => handleDownloadTemplate(tpl)}
                            className="flex items-center justify-center gap-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold py-2.5 px-4 rounded-xl text-sm transition-all"
                          >
                            <Download className="h-4 w-4" />
                            Download TXT
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Template Preview Panel */}
                  {selectedTemplate && (
                    <div className="mt-10 border border-slate-200 rounded-3xl p-8 bg-slate-50 text-left animate-fade-in">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-6">
                        <div>
                          <h4 className="text-xl font-bold text-slate-900">Auto-filled Template Preview</h4>
                          <p className="text-sm text-slate-500 mt-1">Generated template optimized for ATS systems.</p>
                        </div>
                        <div className="flex gap-3">
                          <button
                            onClick={() => handleCopyTemplate(selectedTemplate.filledContent)}
                            className="flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold px-4 py-2 rounded-xl text-sm transition-all"
                          >
                            {copiedTemplate ? (
                              <>
                                <Check className="h-4 w-4 text-green-500" />
                                Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="h-4 w-4" />
                                Copy to Clipboard
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => handleDownloadTemplate({ id: selectedTemplate.id, content: selectedTemplate.filledContent })}
                            className="flex items-center gap-2 bg-[#2563EB] hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-xl text-sm transition-all"
                          >
                            <Download className="h-4 w-4" />
                            Download Filled Resume
                          </button>
                        </div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm overflow-x-auto">
                        <pre className="font-mono text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                          {selectedTemplate.filledContent}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab: Jobs */}
              {activeTab === 'jobs' && (
                <div className="mt-10 animate-fade-in">
                  {userPlan === 'Free' ? (
                    <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm">
                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white mb-6">
                        <Lock className="h-8 w-8" />
                      </div>
                      <h3 className="text-2xl font-bold text-[#0F172A] mb-3">Upgrade to Pro</h3>
                      <p className="text-slate-500 font-medium max-w-md mx-auto mb-8">
                        The Job Matches feature calculates compatibility with live openings and requires a Pro plan. Upgrade to unlock this and other advanced features.
                      </p>
                      <button 
                        onClick={handlePayment}
                        className="bg-[#2563EB] hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-xl transition-all shadow-lg shadow-blue-500/30"
                      >
                        Upgrade to Pro
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Filters bar */}
                      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6 bg-slate-50 border border-slate-200 rounded-2xl p-4">
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className="flex items-center gap-2">
                        <Filter className="h-4 w-4 text-slate-400" />
                        <span className="text-sm font-bold text-slate-700">Work Type:</span>
                      </div>
                      <div className="flex gap-2">
                        {['All', 'Remote', 'Hybrid', 'Onsite'].map((type) => (
                          <button
                            key={type}
                            onClick={() => setFilterJobType(type)}
                            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                              filterJobType === type
                                ? 'bg-[#2563EB] text-white shadow-sm'
                                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 w-full md:w-auto">
                      <Globe className="h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search Location (e.g. Bangalore)..."
                        value={filterLocation}
                        onChange={(e) => setFilterLocation(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleUpdateLocation()}
                        className="flex-1 md:w-64 rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-700 bg-white placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                      />
                      <button 
                        onClick={handleUpdateLocation}
                        disabled={isFetchingJobs}
                        className="bg-[#2563EB] hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-xl text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isFetchingJobs ? 'Searching...' : 'Search'}
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-6 lg:grid-cols-3">
                    {filteredJobs.length > 0 ? (
                      filteredJobs.map((job, index) => (
                        <div
                          key={index}
                          className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm transition-all duration-200 hover:scale-[1.02] hover:shadow-xl active:scale-[0.98] flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-start justify-between">
                              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                                <Briefcase className="h-6 w-6" />
                              </div>

                              <span className={`rounded-full px-4 py-1.5 text-xs font-black border ${
                                parseInt(job.match) >= 75
                                  ? 'bg-teal-50 border-teal-200 text-teal-700'
                                  : 'bg-amber-50 border-amber-200 text-amber-700'
                              }`}>
                                {job.match} Match
                              </span>
                            </div>

                            <h3 className="mt-6 text-xl font-bold text-[#0F172A]">{job.title}</h3>
                            <p className="text-sm font-semibold text-slate-500 mt-1 flex items-center gap-2">
                              {job.company}
                              <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded font-bold border border-slate-200/60 uppercase">
                                {job.platform}
                              </span>
                            </p>

                            <div className="mt-4 flex flex-wrap gap-2">
                              {job.skills.map((skill, idx) => (
                                <span
                                  key={idx}
                                  className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between">
                            <div>
                              <p className="text-sm font-bold text-[#0F172A]">{job.salary}</p>
                              <p className="text-xs text-slate-500 font-medium">{job.type}</p>
                            </div>

                            <div className="flex gap-2">
                              <button
                                onClick={() => handleAutoTailor(job)}
                                disabled={isTailoring}
                                className="flex items-center gap-1.5 border border-purple-200 hover:bg-purple-50 text-purple-700 bg-purple-50/50 font-bold px-3 py-2 rounded-xl text-xs transition-all"
                              >
                                {isTailoring ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Sparkles className="h-3 w-3" />
                                )}
                                {isTailoring ? 'Rewriting...' : 'Auto-Tailor'}
                              </button>
                              <button
                                onClick={() => triggerTailorScoring(job)}
                                className="border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold px-3 py-2 rounded-xl text-xs transition-all"
                              >
                                Scan Match
                              </button>
                              <a
                                href={job.applyUrl || "https://www.indeed.com"}
                                target="_blank"
                                rel="noreferrer"
                                className="group flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white transition-all duration-200 hover:bg-blue-700"
                              >
                                Apply
                                <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                              </a>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="lg:col-span-3 py-12 text-center text-slate-500 font-medium">
                        No jobs matched with the selected work type.
                      </div>
                    )}
                  </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Benefits Section */}
        <section id="platform_benefits" className="bg-[#F8FAFC] py-24 border-t border-slate-200/50">
          <div className="mx-auto max-w-7xl px-6">
            <SectionTitle
              eyebrow="Core Features"
              title="Optimize for the Modern Recruiter Workflow"
              subtitle="Everything you need to successfully navigate initial automated filters."
            />

            <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[
                { title: 'AI-Driven PDF Parsing', desc: 'Accurately converts structure, margins, columns, and layout properties.' },
                { title: 'Real-Time Score Engine', desc: 'Weighted scoring matching exact corporate requirements instantly.' },
                { title: 'Targeted Keyword Audit', desc: 'Identify critical professional skills missing from descriptions.' },
                { title: 'Action Verb Replacer', desc: 'Convert passive verbs to powerful metrics-driven accomplishments.' },
                { title: 'Fresher-Specific Guard', desc: 'Ensures entry-level resumes stick to the single-page standard.' },
                { title: 'Smart Job Search Match', desc: 'Calculates the compatibility fit percentage with live openings.' }
              ].map((item, index) => (
                <div
                  key={index}
                  className="rounded-3xl border border-slate-200 bg-white p-8 transition-all duration-200 hover:scale-[1.02] hover:shadow-xl active:scale-[0.98]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                    <Sparkles className="h-6 w-6" />
                  </div>

                  <h3 className="mt-6 text-lg font-bold text-[#0F172A]">
                    {item.title}
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600 font-medium">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        {userPlan !== 'Pro' && (
        <section id="pricing_plans" className="bg-white py-24">
          <div className="mx-auto max-w-7xl px-6">
            <SectionTitle
              eyebrow="Pricing"
              title="Unlock Advanced AI Insights"
              subtitle="Start optimizing your resume for free or unlock unlimited tailored matching."
            />

            <div className="mt-16 grid gap-6 lg:grid-cols-2 max-w-3xl mx-auto">
              {[
                {
                  name: 'Free',
                  price: '₹0',
                  features: ['Free basic scans', 'Check parsing compliance', 'PDF & DOCX parsing support'],
                },
                {
                  name: 'Pro',
                  price: '₹49',
                  features: [
                    'Unlimited ATS analyses',
                    'Advanced keyword optimization',
                    'Access all ATS safe templates',
                    'Simulated job match scoring',
                  ],
                  featured: true,
                },
              ].map((plan, index) => (
                <div
                  key={index}
                  className={`rounded-3xl border p-8 transition-all duration-200 hover:scale-[1.02] hover:shadow-xl active:scale-[0.98] flex flex-col justify-between ${
                    plan.featured
                      ? 'border-[#2563EB] bg-[#0F172A] text-white shadow-2xl'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div>
                    <h3 className="text-xl font-bold">{plan.name}</h3>
                    <div className="mt-4 flex items-end gap-1">
                      <span className="text-4xl font-black">{plan.price}</span>
                      <span className={plan.featured ? 'text-slate-300 text-xs font-semibold' : 'text-slate-500 text-xs font-semibold'}>
                        /month
                      </span>
                    </div>

                    <div className="mt-8 space-y-4">
                      {plan.features.map((feature, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <CheckCircle2 className="h-5 w-5 text-[#14B8A6] shrink-0" />
                          <span className="text-sm font-semibold">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={plan.name === 'Pro' ? handlePayment : undefined}
                    className={`mt-10 w-full rounded-2xl py-4.5 font-bold transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] text-sm ${
                      plan.featured
                        ? 'bg-[#2563EB] text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20'
                        : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
                    }`}
                  >
                    Get Started
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
        )}

        {/* FAQ Section */}
        <section id="frequently_asked_questions" className="bg-[#F8FAFC] py-24 border-t border-slate-200/50">
          <div className="mx-auto max-w-4xl px-6">
            <SectionTitle
              eyebrow="FAQ"
              title="Frequently Asked Questions"
              subtitle="Get answers to general concerns about file security and match scores."
            />

            <div className="mt-16 space-y-4">
              {faqData.map((item, index) => {
                const [isOpen, setIsOpen] = useState(index === 0);
                return (
                  <div
                    key={index}
                    className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <button
                      onClick={() => setIsOpen(!isOpen)}
                      className="flex w-full items-center justify-between text-left font-bold text-[#0F172A] text-lg"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-5 w-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>

                    {isOpen && (
                      <p className="mt-4 text-sm leading-relaxed text-slate-600 font-semibold">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section
          id="final_conversion_cta"
          className="bg-gradient-to-r from-[#2563EB] to-[#14B8A6] py-24 text-center text-white"
        >
          <div className="mx-auto max-w-5xl px-6">
            <h2 className="text-4xl font-black md:text-5xl tracking-tight">
              Ready to Optimize Your Resume?
            </h2>

            <p className="mt-6 text-lg text-blue-50 max-w-xl mx-auto font-medium">
              Analyze your resume compatibility instantly and unlock verified opportunities in minutes.
            </p>

            <button
              onClick={(e) => scrollToSection(e, 'hero_resume_scanner')}
              className="group mt-10 inline-flex items-center gap-2 rounded-2xl bg-white px-8 py-4 font-bold text-[#2563EB] shadow-2xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] text-base"
            >
              Scan Resume Now
              <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer id="site_footer" className="bg-[#0F172A] py-16 text-white text-left">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white font-black text-sm">
                ATS
              </div>
              <h3 className="text-lg font-bold">
                ATS Resume Intelligence
              </h3>
            </div>
            <p className="mt-5 text-sm leading-relaxed text-slate-400 font-medium">
              AI-powered resume optimization and job matching for modern developers and project managers.
            </p>
          </div>

          <div>
            <h4 className="text-base font-bold mb-4">Resources</h4>
            <div className="space-y-2.5 text-sm text-slate-400 font-semibold">
              <p className="hover:text-white cursor-pointer">ATS Checklists</p>
              <p className="hover:text-white cursor-pointer">Privacy Policy</p>
              <p className="hover:text-white cursor-pointer">Terms of Service</p>
            </div>
          </div>

          <div>
            <h4 className="text-base font-bold mb-4">Contact</h4>
            <div className="space-y-3 text-sm text-slate-400 font-semibold">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                support@aicareerlens.in
              </div>
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4" />
                www.aicareerlens.in
              </div>
            </div>
          </div>


        </div>

        <div className="mt-14 border-t border-white/5 pt-8 text-center text-xs text-slate-500 font-semibold">
          © 2026 ATS Resume Intelligence Platform. All rights reserved.
        </div>
      </footer>

      {/* Auto-Tailor Modal */}
      {showTailorModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-purple-50 to-white">
              <div className="flex items-center gap-3">
                <div className="bg-purple-100 p-2 rounded-xl text-purple-600">
                  <Sparkles className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">AI Tailored Resume</h3>
                  <p className="text-sm text-slate-500 font-medium mt-0.5">Customized for this specific job role.</p>
                </div>
              </div>
              <button 
                onClick={() => setShowTailorModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 bg-slate-50">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 font-mono text-sm text-slate-700 whitespace-pre-wrap">
                {tailoredResumeText}
              </div>
            </div>
            
            <div className="p-6 border-t border-slate-100 bg-white flex justify-end gap-3">
              <button
                onClick={() => setShowTailorModal(false)}
                className="px-6 py-2.5 rounded-xl text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                Close
              </button>
              <button
                onClick={handleCopyTailored}
                className="flex items-center gap-2 bg-[#2563EB] hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl text-sm font-bold transition-all"
              >
                {copiedTailored ? (
                  <>
                    <Check className="h-4 w-4" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" /> Copy to Clipboard
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Username Modal */}
      {showUsernameModal && user && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden p-8">
            <h3 className="text-2xl font-bold text-slate-900 mb-2">Choose a Username</h3>
            <p className="text-slate-500 mb-6 text-sm">Please select a unique username to continue.</p>
            
            <input
              type="text"
              value={usernameInput}
              onChange={(e) => {
                setUsernameInput(e.target.value);
                setUsernameError("");
              }}
              placeholder="e.g. johndoe99"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-700 bg-slate-50 focus:border-blue-500 focus:outline-none mb-2"
            />
            
            {usernameError && (
              <div className="mb-4">
                <p className="text-red-500 text-sm font-semibold mb-2 flex items-center gap-1">
                  <AlertTriangle className="h-4 w-4" /> {usernameError}
                </p>
                {usernameSuggestions.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {usernameSuggestions.map(s => (
                      <button 
                        key={s} 
                        onClick={() => {
                          setUsernameInput(s);
                          handleSetUsername(s);
                        }}
                        className="bg-blue-50 text-blue-700 hover:bg-blue-100 px-3 py-1 rounded-full text-xs font-bold transition-all"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              onClick={() => handleSetUsername()}
              disabled={isCheckingUsername || !usernameInput.trim()}
              className="w-full bg-[#2563EB] hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-4"
            >
              {isCheckingUsername ? <Loader2 className="h-5 w-5 animate-spin mx-auto" /> : 'Confirm Username'}
            </button>
          </div>
        </div>
      )}

      {/* Upgrade Modal Overlay */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
            {/* Header background */}
            <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-br from-[#2563EB] to-[#14B8A6]" />
            
            <div className="relative p-8 text-center pt-20 mt-8">
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 flex h-24 w-24 items-center justify-center rounded-2xl bg-white shadow-xl rotate-12 transition-transform hover:rotate-0">
                <Zap className="h-12 w-12 text-amber-500 drop-shadow-md" />
              </div>
              
              <h3 className="text-2xl font-black text-slate-900 mb-2">Pro Feature Locked</h3>
              <p className="text-sm font-medium text-slate-600 mb-8 max-w-sm mx-auto leading-relaxed">
                {upgradeMessage}
              </p>
              
              <div className="flex flex-col gap-3">
                <button
                  onClick={() => {
                    setShowUpgradeModal(false);
                    handlePayment();
                  }}
                  className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-4 font-bold text-white shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  Upgrade to Pro - Just ₹49
                </button>
                <button
                  onClick={() => setShowUpgradeModal(false)}
                  className="w-full rounded-xl bg-slate-50 py-3 font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Maybe Later
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
