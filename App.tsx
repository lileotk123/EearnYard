
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AppView, TaskOffer, TaskSubmission, User, ApprovalRequest, GlobalConfig, SupportMessage, P2PMessage } from './types';
import AdminPortal from './pages/AdminPortal';
import { PAYSTACK_URL, INITIAL_TASKS, INITIAL_USERS, INITIAL_APPROVALS, INITIAL_SUPPORT, TASK_REWARD } from './constants';
import { SupportAIService } from './services/geminiService';

// Extended AppView type to include onboarding
type ExtendedAppView = AppView | 'onboarding';

const App: React.FC = () => {
  const [view, setView] = useState<ExtendedAppView>('onboarding'); 
  const [authStep, setAuthStep] = useState<'selection' | 'login' | 'signup' | 'scan'>('selection');
  const [activeTab, setActiveTab] = useState<'home' | 'work' | 'hub' | 'profile'>('home');
  
  // Theme State
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');

  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [approvals, setApprovals] = useState<ApprovalRequest[]>(INITIAL_APPROVALS);
  const [allTasks, setAllTasks] = useState<TaskOffer[]>(INITIAL_TASKS);
  const [support, setSupport] = useState<SupportMessage[]>(INITIAL_SUPPORT);
  const [submissions, setSubmissions] = useState<TaskSubmission[]>([]);
  const [registeredTaskIds, setRegisteredTaskIds] = useState<string[]>([]);
  
  const [config, setConfig] = useState<GlobalConfig>({
    dollarRate: 15.5,
    ghsDepositRate: 15.2,
    ghsWithdrawalRate: 15.0,
    dailyInterestRate: 0.02,
    notifications: [
      `Welcome to EarnYard`,
      "Referral Program: Earn $1 when friends deposit $1+.",
      "Daily 2% boost active on vaulted funds."
    ],
    autoAdminActive: false,
    maintenanceMode: false,
    activeAd: { id: 'default-1', title: 'Passive Income', content: 'Stake funds in your Vault to earn 2% daily.', ctaText: 'Open Vault', rewardAmount: 0, isActive: true }
  });

  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Ad System State
  const [showAd, setShowAd] = useState(false);

  // Profile Edit State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editCountry, setEditCountry] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editProfilePic, setEditProfilePic] = useState<string | null>(null);

  // Support State
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [supportTab, setSupportTab] = useState<'ai' | 'admin'>('ai');
  const [aiQuery, setAiQuery] = useState('');
  const [aiMessages, setAiMessages] = useState<{role: 'user' | 'bot', text: string}[]>([
    { role: 'bot', text: 'EarnYard Assistant. How can we help you grow?' }
  ]);
  const [aiLoading, setAiLoading] = useState(false);
  const [adminSubject, setAdminSubject] = useState('');
  const [adminMessage, setAdminMessage] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);
  const aiService = new SupportAIService();

  // Creator Hub State
  const [isCreatorRegModalOpen, setIsCreatorRegModalOpen] = useState(false);
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskLink, setNewTaskLink] = useState('');
  const [newTaskCount, setNewTaskCount] = useState(100);
  const [newTaskReward, setNewTaskReward] = useState(0.01);
  const [taskSearchQuery, setTaskSearchQuery] = useState('');

  // Mission Submission State
  const [taskSubmissionId, setTaskSubmissionId] = useState<string | null>(null);
  const [taskScreenshot, setTaskScreenshot] = useState<string | null>(null);

  // Deposit State
  const [showTopupModal, setShowTopupModal] = useState(false);
  const [isVerifyingTopup, setIsVerifyingTopup] = useState(false);
  const [topupAmount, setTopupAmount] = useState('');

  // Withdrawal State
  const [showWithdrawalModal, setShowWithdrawalModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawNetwork, setWithdrawNetwork] = useState<'momo' | 'usdt'>('momo');
  const [withdrawAddress, setWithdrawAddress] = useState('');
  const [withdrawName, setWithdrawName] = useState('');

  // Vault State
  const [showVaultModal, setShowVaultModal] = useState(false);
  const [vaultAmountInput, setVaultAmountInput] = useState('');

  // Active Transaction Session
  const [activeSession, setActiveSession] = useState<ApprovalRequest | null>(null);
  const sessionChatRef = useRef<HTMLDivElement>(null);
  const [sessionChatInput, setSessionChatInput] = useState('');

  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskOffer | null>(null);

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [referralInput, setReferralInput] = useState('');

  // Scanning State
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState('Initializing Bio-Scan...');
  const [scanProgress, setScanProgress] = useState(0);

  // Onboarding State
  const [currentSlide, setCurrentSlide] = useState(0);
  const slides = [
    { title: "Earn Daily", desc: "Complete simple digital tasks and watch your balance grow instantly.", icon: "fa-coins", color: "from-emerald-500 to-teal-600" },
    { title: "Quick Withdrawals", desc: "Seamlessly withdraw your earnings directly to Mobile Money or Crypto.", icon: "fa-money-bill-transfer", color: "from-blue-600 to-indigo-600" },
    { title: "Daily Interest", desc: "Stake funds in your Vault and earn a guaranteed 2% daily boost.", icon: "fa-chart-line", color: "from-violet-600 to-purple-600" },
    { title: "Creator Hub", desc: "Deploy your own tasks and drive engagement to your projects.", icon: "fa-rocket", color: "from-orange-500 to-red-500" }
  ];

  // Theme Toggle Effect
  useEffect(() => { localStorage.setItem('theme', isDarkMode ? 'dark' : 'light'); }, [isDarkMode]);

  // Pre-fill Edit Forms
  useEffect(() => {
    if (isEditingProfile && currentUser) {
      setEditName(currentUser.name); setEditEmail(currentUser.email); setEditPassword(currentUser.password || ''); setEditCountry(currentUser.country || ''); setEditPhone(currentUser.phoneNumber || ''); setEditProfilePic(currentUser.profilePicture || null);
    }
  }, [isEditingProfile, currentUser]);

  // Session & Ad Logic
  useEffect(() => {
    if (view === 'user' && currentUser && config.activeAd?.isActive) {
      const sessions = parseInt(localStorage.getItem('sessionCount') || '0') + 1;
      localStorage.setItem('sessionCount', sessions.toString());
      if (sessions % 2 === 0) { setTimeout(() => setShowAd(true), 2000); }
    }
  }, [view, currentUser, config.activeAd]);

  // Camera & Face Logic
  useEffect(() => {
    if (authStep === 'scan') {
      setIsScanning(true);
      setScanProgress(0);
      setScanStatus("Initializing Camera...");
      
      let stream: MediaStream | null = null;
      let scanInterval: any;
      
      const startScan = async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.onloadedmetadata = () => {
               scanInterval = setInterval(() => {
                  if (!videoRef.current) return;
                  const canvas = document.createElement('canvas');
                  const ctx = canvas.getContext('2d');
                  if (!ctx) return;
                  canvas.width = 100; canvas.height = 100;
                  ctx.drawImage(videoRef.current, 0, 0, 100, 100);
                  const imageData = ctx.getImageData(0,0,100,100);
                  let brightness = 0;
                  for (let i = 0; i < imageData.data.length; i += 4) { brightness += (imageData.data[i] + imageData.data[i+1] + imageData.data[i+2]) / 3; }
                  brightness = brightness / (imageData.data.length / 4);

                  if (brightness < 40) { setScanStatus("Environment Too Dark."); } 
                  else if (brightness > 240) { setScanStatus("Exposure Too High."); } 
                  else {
                      setScanStatus("Scanning Facial Features...");
                      setScanProgress(prev => { if (prev >= 100) return 100; return prev + (100 / 20); });
                  }
               }, 1000);
            };
          }
        } catch (err) { console.error(err); setScanStatus("Camera Access Denied."); setIsScanning(false); }
      };
      startScan();
      const checkCompletion = setInterval(() => {
          setScanProgress(prev => {
              if (prev >= 100) {
                  clearInterval(scanInterval); clearInterval(checkCompletion);
                  if (stream) stream.getTracks().forEach(track => track.stop());
                  setIsScanning(false); completeRegistration(); return 100;
              }
              return prev;
          });
      }, 1000);
      return () => { if (stream) stream.getTracks().forEach(track => track.stop()); clearInterval(scanInterval); clearInterval(checkCompletion); };
    }
  }, [authStep]);

  const completeRegistration = () => {
    if (users.find(u => u.email === emailInput)) return alert("Node exists.");
    
    let refBy = undefined;
    if (referralInput) {
        const referrer = users.find(u => u.referralCode === referralInput);
        if (referrer) refBy = referrer.id;
    }

    const newUser: User = { 
      id: 'u' + (users.length + 100), name: emailInput.split('@')[0], email: emailInput, password: passwordInput, walletBalance: 0, vaultBalance: 0,
      isBanned: false, isFrozen: false, role: 'user', createdAt: new Date().toISOString(), lastInterestHarvest: new Date().toISOString(),
      referralCode: 'REF-' + Math.random().toString(36).substr(2, 6).toUpperCase(), referredBy: refBy
    };

    setUsers(prev => [...prev, newUser]); setCurrentUser(newUser); setAuthStep('selection'); setView('user');
    alert("Identity Verified. Access Granted.");
  };

  useEffect(() => {
    if (currentUser) {
      const updatedUser = users.find(u => u.id === currentUser.id);
      if (updatedUser) {
        if (updatedUser.isBanned) { handleLogout(); alert("SECURITY PROTOCOL: Node struck from grid."); return; }
        if (updatedUser.walletBalance !== currentUser.walletBalance || updatedUser.vaultBalance !== currentUser.vaultBalance || updatedUser.isFrozen !== currentUser.isFrozen || updatedUser.role !== currentUser.role || updatedUser.isCreator !== currentUser.isCreator) {
          setCurrentUser(updatedUser);
        }
      }
    }
  }, [users, currentUser?.id]);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [aiMessages]);
  useEffect(() => { sessionChatRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [activeSession?.messages]);

  // INTEREST LOGIC - Applied to Vault Balance
  useEffect(() => {
    if (currentUser && currentUser.vaultBalance > 0 && !currentUser.isFrozen) {
      const now = new Date();
      const lastHarvest = currentUser.lastInterestHarvest ? new Date(currentUser.lastInterestHarvest) : new Date(currentUser.createdAt);
      const diffHours = (now.getTime() - lastHarvest.getTime()) / (1000 * 60 * 60);
      if (diffHours >= 24) {
        const days = Math.floor(diffHours / 24);
        let totalBoost = 0; let tempBalance = currentUser.vaultBalance;
        for (let i = 0; i < days; i++) { 
            let dailyBoost = Math.min(tempBalance * config.dailyInterestRate, 10); 
            totalBoost += dailyBoost; 
            tempBalance += dailyBoost; 
        }
        // Interest is paid into wallet balance (Liquid)
        setUsers(prev => prev.map(u => u.id === currentUser.id ? { ...u, walletBalance: u.walletBalance + totalBoost, lastInterestHarvest: now.toISOString() } : u));
        alert(`Daily Protocol Boost: $${totalBoost.toFixed(2)} added to your wallet.`);
      }
    }
  }, [currentUser?.id, currentUser?.isFrozen, currentUser?.vaultBalance, config.dailyInterestRate]);

  const handleAuthAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (authStep === 'login') {
      const user = users.find(u => u.email === emailInput && u.password === passwordInput);
      if (user) { if (user.isBanned) return alert("Node struck."); setCurrentUser(user); setView('user'); } else alert("Invalid credentials.");
    } else if (authStep === 'signup') { setAuthStep('scan'); }
  };

  const handleLogout = () => { setCurrentUser(null); setView('auth'); setAuthStep('selection'); };

  const handleScreenshotUpload = (setter: (val: string | null) => void) => {
    const input = document.createElement('input'); input.type = 'file'; input.accept = 'image/*';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (file) { const reader = new FileReader(); reader.onload = (re) => { setter(re.target?.result as string); alert("Proof captured successfully."); }; reader.readAsDataURL(file); }
    };
    input.click();
  };

  const handleUpdateProfile = () => {
    if (!currentUser || currentUser.isFrozen) return alert("Account frozen.");
    setUsers(prev => prev.map(u => u.id === currentUser.id ? { ...u, name: editName, email: editEmail, password: editPassword, country: editCountry, phoneNumber: editPhone, profilePicture: editProfilePic || undefined } : u));
    setIsEditingProfile(false); alert("Profile Updated.");
  };

  const handleCreatorRegSubmit = () => {
    if (!currentUser || currentUser.isFrozen) return alert("Protocol frozen.");
    setUsers(prev => prev.map(u => u.id === currentUser.id ? { ...u, isCreator: true } : u));
    setIsCreatorRegModalOpen(false); alert("Creator Node Activated.");
  };

  const handleCreateOffer = () => {
    if (!currentUser) return;
    if (currentUser.isFrozen) return alert("Deployment restricted.");
    if (!newTaskTitle || !newTaskDesc) return alert("Details missing.");
    
    // Pricing Logic: Minimum total $1. 
    const totalCost = newTaskCount * newTaskReward;
    if (totalCost < 1) return alert(`Minimum total budget is $1. Current: $${totalCost.toFixed(2)}`);
    
    if (currentUser.walletBalance < totalCost) return alert(`Insufficient funds. Cost: $${totalCost.toFixed(2)}`);
    
    const newTask: TaskOffer = {
      id: 'T-' + Math.random().toString(36).substr(2, 6).toUpperCase(),
      title: newTaskTitle, description: newTaskDesc, reward: newTaskReward,
      link: newTaskLink || undefined, status: 'active', createdBy: currentUser.id,
      maxParticipations: newTaskCount, currentParticipations: 0
    };
    setUsers(prev => prev.map(u => u.id === currentUser.id ? { ...u, walletBalance: u.walletBalance - totalCost } : u));
    setAllTasks(prev => [newTask, ...prev]); setIsCreateTaskModalOpen(false);
    setNewTaskTitle(''); setNewTaskDesc(''); setNewTaskLink(''); setNewTaskCount(100); setNewTaskReward(0.01);
    alert(`Mission Deployed ($${totalCost.toFixed(2)} deducted).`);
  };

  const handleTaskAction = (taskId: string) => {
    if (!currentUser) return alert("Login to engage missions.");
    if (currentUser.isFrozen) return alert("Action restricted.");
    if (registeredTaskIds.includes(taskId)) { setTaskSubmissionId(taskId); } else { setRegisteredTaskIds(prev => [...prev, taskId]); alert("Mission Node Engaged."); }
  };

  const handleTaskSubmitScreenshot = () => {
    if (!currentUser || !taskSubmissionId || !taskScreenshot) return alert("Upload proof.");
    const newSub: TaskSubmission = {
      id: 'SUB-' + Math.random().toString(36).substr(2, 6).toUpperCase(), taskId: taskSubmissionId, userId: currentUser.id, userEmail: currentUser.email, screenshot: taskScreenshot, status: 'pending', submittedAt: new Date().toISOString()
    };
    setSubmissions(prev => [newSub, ...prev]); setTaskSubmissionId(null); setTaskScreenshot(null); alert("Proof Submitted.");
  };

  const handleApproveSubmission = (sub: TaskSubmission, approved: boolean) => {
      if (!currentUser) return;
      setSubmissions(prev => prev.map(s => s.id === sub.id ? { ...s, status: approved ? 'approved' : 'rejected' } : s));
      if (approved) {
          const task = allTasks.find(t => t.id === sub.taskId);
          if (task) setUsers(prev => prev.map(u => u.id === sub.userId ? { ...u, walletBalance: u.walletBalance + task.reward, targetedNotifications: [...(u.targetedNotifications || []), `Task Approved: +$${task.reward.toFixed(2)}`] } : u));
      }
  };

  const handleSendAiQuery = async () => {
    if (!aiQuery.trim()) return;
    setAiMessages(prev => [...prev, { role: 'user', text: aiQuery }]); setAiLoading(true);
    const response = await aiService.getSupportGuidance(aiQuery, { config, users, approvals, tasks: allTasks });
    setAiMessages(prev => [...prev, { role: 'bot', text: response }]); setAiLoading(false); setAiQuery('');
  };

  const handleSendAdminComplain = () => {
    if (!currentUser || !adminSubject || !adminMessage) return alert("All fields required.");
    const newTicket: SupportMessage = {
      id: 'TKT-' + Math.random().toString(36).substr(2, 6).toUpperCase(), userId: currentUser.id, userName: currentUser.name, subject: adminSubject, content: adminMessage, status: 'pending', timestamp: new Date().toISOString()
    };
    setSupport(prev => [...prev, newTicket]); setAdminSubject(''); setAdminMessage(''); alert("Complaint Transmitted.");
  };

  const handleTopupSubmit = () => {
    if (!currentUser) return;
    const amount = parseFloat(topupAmount);
    if (!amount || amount <= 0) return alert("Invalid amount.");
    setIsVerifyingTopup(true);
    setTimeout(() => {
        const newReq: ApprovalRequest = {
            id: 'TOP-' + Math.random().toString(36).substr(2, 6).toUpperCase(), userId: currentUser.id, userName: currentUser.name, userEmail: currentUser.email, type: 'deposit', amount: amount, status: 'pending', createdAt: new Date().toISOString()
        };
        setApprovals(prev => [newReq, ...prev]); setShowTopupModal(false); setTopupAmount(''); setIsVerifyingTopup(false); alert("Deposit Submitted.");
    }, 1500);
  };

  const handleWithdrawalSubmit = () => {
    if (!currentUser) return;
    const amount = parseFloat(withdrawAmount);
    if (!amount || amount < 5) return alert("Minimum withdrawal is $5.");
    if (amount > currentUser.walletBalance) return alert("Insufficient balance.");
    if (!withdrawAddress || !withdrawName) return alert("Payment details required.");

    setUsers(prev => prev.map(u => u.id === currentUser.id ? { ...u, walletBalance: u.walletBalance - amount } : u));
    const newReq: ApprovalRequest = {
      id: 'WDR-' + Math.random().toString(36).substr(2, 6).toUpperCase(), userId: currentUser.id, userName: currentUser.name, userEmail: currentUser.email, type: 'withdrawal', amount: amount, status: 'pending', feeAmount: amount * 0.05, withdrawalMethod: withdrawNetwork, withdrawalAddress: withdrawAddress, accountName: withdrawName, createdAt: new Date().toISOString(), messages: [{ senderId: 'system', senderName: 'System', text: `Withdrawal initiated.`, timestamp: new Date().toISOString() }]
    };
    setApprovals(prev => [newReq, ...prev]); setShowWithdrawalModal(false); alert("Withdrawal Request Sent.");
  };
  
  // VAULT HANDLERS
  const handleDepositToVault = () => {
    if (!currentUser) return;
    const amount = parseFloat(vaultAmountInput);
    if (!amount || amount <= 0) return alert("Invalid amount");
    if (currentUser.walletBalance < amount) return alert("Insufficient wallet balance");
    
    setUsers(prev => prev.map(u => u.id === currentUser.id ? { 
        ...u, 
        walletBalance: u.walletBalance - amount,
        vaultBalance: (u.vaultBalance || 0) + amount
    } : u));
    setVaultAmountInput('');
    alert(`Staked $${amount.toFixed(2)} in Vault.`);
  };

  const handleWithdrawFromVault = () => {
    if (!currentUser) return;
    const amount = parseFloat(vaultAmountInput);
    if (!amount || amount <= 0) return alert("Invalid amount");
    if ((currentUser.vaultBalance || 0) < amount) return alert("Insufficient staked funds");
    
    setUsers(prev => prev.map(u => u.id === currentUser.id ? { 
        ...u, 
        walletBalance: u.walletBalance + amount,
        vaultBalance: (u.vaultBalance || 0) - amount
    } : u));
    setVaultAmountInput('');
    alert(`Unstaked $${amount.toFixed(2)} to Wallet.`);
  };

  const handleSendSessionMessage = () => {
    if (!sessionChatInput.trim() || !activeSession || !currentUser) return;
    const newMessage: P2PMessage = { senderId: currentUser.id, senderName: currentUser.name, text: sessionChatInput, timestamp: new Date().toISOString() };
    setApprovals(prev => prev.map(a => a.id === activeSession.id ? { ...a, messages: [...(a.messages || []), newMessage] } : a));
    setActiveSession(prev => prev ? { ...prev, messages: [...(prev.messages || []), newMessage] } : null); setSessionChatInput('');
  };

  const depositGhs = useMemo(() => (parseFloat(topupAmount) || 0) * config.ghsDepositRate, [topupAmount, config.ghsDepositRate]);
  const withdrawalCalcs = useMemo(() => {
    const amount = parseFloat(withdrawAmount) || 0;
    const fee = amount * 0.05;
    const net = amount - fee;
    const ghs = net * config.ghsWithdrawalRate;
    return { fee, net, ghs };
  }, [withdrawAmount, config.ghsWithdrawalRate]);
  
  const ongoingTx = useMemo(() => approvals.filter(a => a.userId === currentUser?.id && !['completed','rejected'].includes(a.status)), [approvals, currentUser]);
  const creatorSubmissions = useMemo(() => submissions.filter(s => allTasks.find(t => t.id === s.taskId)?.createdBy === currentUser?.id && s.status === 'pending'), [submissions, allTasks, currentUser]);
  const myCreatedTasks = useMemo(() => allTasks.filter(t => t.createdBy === currentUser?.id), [allTasks, currentUser]);
  const availableTasks = useMemo(() => allTasks.filter(t => t.status === 'active' && t.createdBy !== currentUser?.id), [allTasks, currentUser]);
  const referralCount = useMemo(() => users.filter(u => u.referredBy === currentUser?.id).length, [users, currentUser]);

  const bgMain = isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900';
  const cardBg = isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200';
  const textMain = isDarkMode ? 'text-white' : 'text-slate-900';

  if (view === 'onboarding') return <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center relative overflow-hidden"><div className="absolute inset-0 bg-slate-950 transition-colors duration-1000"><div className={`absolute top-0 left-0 w-full h-full bg-gradient-to-br ${slides[currentSlide].color} opacity-20`}></div></div><div className="relative z-10 w-full max-w-sm h-[70vh] flex items-center overflow-hidden"><div className="flex w-full transition-transform duration-700 ease-in-out" style={{ transform: `translateX(-${currentSlide * 100}%)` }}>{slides.map((slide, index) => (<div key={index} className="w-full shrink-0 flex flex-col items-center justify-center p-8 text-center space-y-8"><div className={`w-40 h-40 rounded-[2.5rem] bg-gradient-to-br ${slide.color} flex items-center justify-center shadow-2xl mb-4`}><i className={`fas ${slide.icon} text-6xl text-white`}></i></div><div className="space-y-4"><h2 className="text-3xl font-black text-white uppercase">{slide.title}</h2><p className="text-sm text-slate-300 max-w-[250px] mx-auto">{slide.desc}</p></div></div>))}</div></div><div className="relative z-10 w-full max-w-xs px-6 flex flex-col gap-6"><div className="flex justify-center gap-2">{slides.map((_, idx) => (<div key={idx} className={`h-1.5 rounded-full transition-all ${idx === currentSlide ? 'w-8 bg-emerald-500' : 'w-2 bg-slate-700'}`}></div>))}</div><button onClick={() => { if (currentSlide < slides.length - 1) setCurrentSlide(p => p + 1); else setView('auth'); }} className="w-full bg-emerald-500 text-white py-4 rounded-2xl font-black text-xs uppercase shadow-xl">{currentSlide === slides.length - 1 ? "Start Earning" : "Next"}</button></div></div>;

  if (view === 'auth') return <div className={`min-h-screen flex items-center justify-center p-4 transition-colors duration-500 ${isDarkMode ? 'bg-slate-950' : 'bg-slate-50'}`}><div className={`max-w-xs w-full p-8 rounded-[2.5rem] shadow-2xl text-center ${isDarkMode ? 'glass-dark' : 'glass'}`}><button onClick={() => setView('admin')} className="w-16 h-16 bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-2xl"><i className="fas fa-seedling text-3xl text-white"></i></button>{authStep === 'selection' && <><h1 className={`text-3xl font-black mb-2 ${textMain}`}>EarnYard</h1><p className="text-slate-500 font-medium text-[10px] mb-8 uppercase tracking-widest">Grow. Earn. Thrive.</p><div className="space-y-3"><button onClick={() => setAuthStep('login')} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black text-xs uppercase shadow-lg">Login</button><button onClick={() => setAuthStep('signup')} className="w-full bg-slate-100 border border-slate-200 text-slate-900 py-4 rounded-2xl font-black text-xs uppercase">Register</button></div></>}{(authStep === 'login' || authStep === 'signup') && <form onSubmit={handleAuthAction} className="space-y-3"><h2 className={`text-xl font-black mb-2 ${textMain}`}>{authStep === 'login' ? 'Welcome Back' : 'Join the Yard'}</h2><input type="email" placeholder="Email" className={`w-full border rounded-xl py-3.5 px-4 text-sm font-bold outline-none ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} value={emailInput} onChange={(e) => setEmailInput(e.target.value)} required /><input type="password" placeholder="Password" className={`w-full border rounded-xl py-3.5 px-4 text-sm font-bold outline-none ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} required />{authStep === 'signup' && <input type="text" placeholder="Referral Code (Optional)" className={`w-full border rounded-xl py-3.5 px-4 text-sm font-bold outline-none ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} value={referralInput} onChange={(e) => setReferralInput(e.target.value)} />}<button type="submit" className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-3.5 rounded-xl font-black text-xs uppercase shadow-lg">Submit</button><button type="button" onClick={() => setAuthStep(authStep === 'login' ? 'signup' : 'login')} className="text-slate-400 text-[9px] font-black uppercase mt-2">Switch Mode</button></form>}{authStep === 'scan' && <div className="space-y-6"><h2 className={`text-xl font-black mb-2 uppercase ${textMain}`}>Identity Verification</h2><div className="relative w-48 h-48 mx-auto rounded-full border-4 border-emerald-500/30 overflow-hidden bg-black shadow-2xl">{isScanning && <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover transform scale-x-[-1]" />}<div className="absolute inset-0 scanner-line"></div>{!isScanning && <i className="fas fa-check-circle text-6xl text-emerald-500 absolute inset-0 flex items-center justify-center"></i>}</div><div><div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden"><div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${scanProgress}%` }}></div></div><p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest animate-pulse mt-2">{scanStatus}</p></div></div>}</div></div>;

  if (view === 'admin') return <AdminPortal onExit={() => setView('user')} globalConfig={config} setGlobalConfig={setConfig} users={users} setUsers={setUsers} approvals={approvals} setApprovals={setApprovals} tasks={allTasks} setTasks={setAllTasks} support={support} setSupport={setSupport} />;
  
  return (
    <div className={`min-h-screen flex flex-col font-sans max-w-sm mx-auto shadow-2xl overflow-hidden relative border-x ${isDarkMode ? 'bg-slate-950 border-slate-900' : 'bg-slate-50 border-slate-200'}`}>
      <header className={`px-4 py-3 shadow-sm border-b flex justify-between items-center sticky top-0 z-50 backdrop-blur-md ${isDarkMode ? 'bg-slate-950/90 border-slate-900' : 'bg-white/90 border-slate-100'}`}>
        <button onClick={() => setView('admin')} className={`flex items-center gap-2 font-black text-lg tracking-tighter ${textMain}`}><div className="w-8 h-8 bg-gradient-to-br from-emerald-600 to-teal-700 rounded-xl flex items-center justify-center text-white text-xs shadow-md"><i className="fas fa-seedling"></i></div>EarnYard</button>
        <div className="flex items-center gap-1.5">
            <button onClick={() => setIsDarkMode(!isDarkMode)} className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all ${isDarkMode ? 'bg-slate-900 border-slate-800 text-yellow-400' : 'bg-slate-100 border-slate-200 text-slate-400'}`}><i className={`fas ${isDarkMode ? 'fa-sun' : 'fa-moon'} text-xs`}></i></button>
            <button onClick={() => setShowNotificationModal(true)} className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors relative ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-400'}`}><i className="fas fa-bell text-xs"></i>{currentUser?.targetedNotifications?.length ? <div className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full"></div> : null}</button>
            <button onClick={() => setActiveTab('profile')} className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all ${activeTab === 'profile' ? 'bg-emerald-600 text-white shadow-md' : isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-400'}`}><i className="fas fa-user text-xs"></i></button>
        </div>
      </header>
      
      {currentUser?.isFrozen && <div className="bg-amber-500 text-white px-4 py-2 text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-2 animate-pulse sticky top-[56px] z-[45] shadow-lg"><i className="fas fa-snowflake"></i> Protocol Strike: Account frozen.</div>}

      <main className="flex-1 w-full p-4 pb-24 space-y-4 overflow-y-auto scrollbar-hide">
        {activeTab === 'home' && (
          <div className="space-y-4 animate-in slide-in-from-bottom-5">
            <section className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-[2rem] text-white shadow-xl relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-bl-[100px] z-0"></div>
               <div className="relative z-10">
                 <p className="opacity-60 text-[9px] font-black uppercase tracking-widest leading-none">Net Asset Value</p>
                 <div className="flex items-baseline gap-1 mt-1"><span className="text-xl font-black text-emerald-400">$</span><h2 className="text-4xl font-black tracking-tighter">{currentUser?.walletBalance?.toFixed(2) || '0.00'}</h2></div>
                 <div className="flex gap-2 mt-4">
                   <button onClick={() => !currentUser?.isFrozen && setShowTopupModal(true)} className="flex-1 py-3 rounded-xl font-black text-xs bg-emerald-600 text-white shadow-lg shadow-emerald-600/20 active:scale-95 transition-transform">Top Up</button>
                   <button onClick={() => setShowVaultModal(true)} className="flex-1 py-3 rounded-xl font-black text-xs bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 active:scale-95 transition-transform">Vault</button>
                   <button onClick={() => !currentUser?.isFrozen && setShowWithdrawalModal(true)} className="flex-1 py-3 rounded-xl font-black text-xs bg-white/10 text-white border border-white/10 active:scale-95 transition-transform">Liquidate</button>
                 </div>
               </div>
            </section>
            
            {ongoingTx.length > 0 && (
                <div className="bg-amber-500/10 p-4 rounded-2xl border border-amber-500/20 space-y-2">
                   <h3 className="text-[9px] font-black text-amber-500 uppercase tracking-widest">Ongoing Transactions</h3>
                   {ongoingTx.map(tx => (
                      <div key={tx.id} className="flex justify-between items-center p-2 bg-white/5 rounded-xl border border-white/10 cursor-pointer hover:bg-white/10 transition-colors" onClick={() => setActiveSession(tx)}>
                         <div><p className={`text-[10px] font-black uppercase ${textMain}`}>{tx.type}</p><p className="text-[8px] text-slate-400 font-bold">${tx.amount}</p></div>
                         <div className="text-right"><span className="text-[8px] font-black bg-slate-800 text-white px-2 py-1 rounded-md">{tx.status.replace(/_/g, ' ')}</span></div>
                      </div>
                   ))}
                </div>
            )}

            <div className={`p-4 rounded-3xl border shadow-sm ${cardBg}`}>
               <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 px-1">Recent Ledger</h3>
               <div className="space-y-2">
                  {approvals.filter(a => a.userId === currentUser?.id).slice(0, 3).length > 0 ? approvals.filter(a => a.userId === currentUser?.id).slice(0, 3).map(tx => (
                      <div key={tx.id} className={`flex justify-between items-center p-2 rounded-xl border ${isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
                         <div><p className={`text-[10px] font-black uppercase ${textMain}`}>{tx.type}</p><p className="text-[8px] text-slate-400 font-bold">{tx.status}</p></div>
                         <div className="text-right"><p className={`text-[10px] font-black ${textMain}`}>${tx.amount.toFixed(2)}</p></div>
                      </div>
                  )) : <p className="text-center text-[9px] text-slate-300 py-2">No records found on yard.</p>}
               </div>
            </div>
          </div>
        )}

        {activeTab === 'work' && (
          <div className="space-y-4 animate-in slide-in-from-bottom-5">
             <div className={`p-6 rounded-[2rem] shadow-sm border ${cardBg}`}>
               <h2 className={`text-xl font-black mb-1 ${textMain}`}>Paid Tasks</h2>
               <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest">Execute & Earn</p>
             </div>
             
             <div className="relative">
                <i className={`fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-xs ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}></i>
                <input 
                  type="text" 
                  placeholder="Search missions..." 
                  value={taskSearchQuery}
                  onChange={(e) => setTaskSearchQuery(e.target.value)}
                  className={`w-full py-3.5 pl-10 pr-4 rounded-xl text-xs font-bold border outline-none transition-all focus:border-emerald-500 ${isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-100 text-slate-900'}`}
                />
             </div>

             <div className="space-y-2">
               {availableTasks.filter(t => t.title.toLowerCase().includes(taskSearchQuery.toLowerCase()) || t.description.toLowerCase().includes(taskSearchQuery.toLowerCase())).length === 0 && <p className="text-center text-xs text-slate-400 py-10">No matching tasks found.</p>}
               {availableTasks
                 .filter(t => t.title.toLowerCase().includes(taskSearchQuery.toLowerCase()) || t.description.toLowerCase().includes(taskSearchQuery.toLowerCase()))
                 .map(task => (<TaskCard key={task.id} task={task} registered={registeredTaskIds.includes(task.id)} submitted={submissions.some(s => s.taskId === task.id && s.userId === currentUser?.id)} onClick={() => handleTaskAction(task.id)} isFrozen={currentUser?.isFrozen} darkMode={isDarkMode} />))}
             </div>
          </div>
        )}

        {activeTab === 'hub' && (
          <div className="space-y-4 animate-in slide-in-from-bottom-5">
             {!currentUser?.isCreator ? (
               <div className={`p-8 rounded-[2.5rem] text-center border shadow-xl ${cardBg}`}>
                  <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center mx-auto mb-4 text-white text-3xl shadow-lg"><i className="fas fa-rocket"></i></div>
                  <h2 className={`text-xl font-black mb-2 ${textMain}`}>Creator Hub</h2>
                  <p className="text-xs text-slate-400 mb-6 px-4">Deploy tasks, manage workers, and boost your engagement. Minimum campaign budget: $1.00.</p>
                  <button onClick={() => setIsCreatorRegModalOpen(true)} className="w-full py-4 rounded-2xl bg-slate-900 text-white font-black text-xs uppercase shadow-xl hover:scale-105 transition-transform">Activate Creator Node</button>
               </div>
             ) : (
               <div className="space-y-6">
                  <button onClick={() => setIsCreateTaskModalOpen(true)} className="w-full py-4 rounded-2xl bg-slate-900 text-white font-black text-xs uppercase shadow-xl hover:bg-black">+ Deploy New Task</button>
                  
                  {creatorSubmissions.length > 0 && (
                    <div className="bg-orange-500/10 p-4 rounded-2xl border border-orange-500/20">
                       <h3 className="text-[9px] font-black text-orange-600 uppercase mb-3 tracking-widest">Pending Approvals</h3>
                       <div className="space-y-3">
                          {creatorSubmissions.map(sub => (
                            <div key={sub.id} className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                               <div className="flex justify-between items-center mb-2">
                                  <span className="text-[9px] font-bold text-slate-500">{sub.userEmail}</span>
                                  <span className="text-[9px] font-bold text-slate-400">{new Date(sub.submittedAt).toLocaleDateString()}</span>
                               </div>
                               <img src={sub.screenshot} className="w-full h-24 object-cover rounded-lg mb-2 bg-slate-100 cursor-pointer" onClick={() => window.open(sub.screenshot)} />
                               <div className="flex gap-2">
                                  <button onClick={() => handleApproveSubmission(sub, true)} className="flex-1 bg-emerald-500 text-white py-2 rounded-lg text-[9px] font-black uppercase">Approve</button>
                                  <button onClick={() => handleApproveSubmission(sub, false)} className="flex-1 bg-slate-200 text-slate-500 py-2 rounded-lg text-[9px] font-black uppercase">Reject</button>
                               </div>
                            </div>
                          ))}
                       </div>
                    </div>
                  )}

                  <div className={`p-4 rounded-2xl border ${cardBg}`}>
                     <h3 className={`text-[10px] font-black uppercase tracking-widest mb-3 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>My Campaigns</h3>
                     {myCreatedTasks.length === 0 && <p className="text-[10px] text-slate-400 italic">No active campaigns.</p>}
                     <div className="space-y-2">
                        {myCreatedTasks.map(task => (
                           <div key={task.id} className="flex justify-between items-center p-3 border rounded-xl">
                              <div className="overflow-hidden"><p className={`font-black text-xs truncate ${textMain}`}>{task.title}</p><p className="text-[9px] text-slate-400">Paid: ${task.reward} • {task.currentParticipations}/{task.maxParticipations}</p></div>
                              <span className="text-[8px] font-black bg-emerald-100 text-emerald-600 px-2 py-1 rounded uppercase">Active</span>
                           </div>
                        ))}
                     </div>
                  </div>
               </div>
             )}
          </div>
        )}

        {activeTab === 'profile' && (
           <div className="space-y-6 pb-10 animate-in slide-in-from-bottom-5">
            <div className={`p-6 rounded-[2.5rem] border text-center relative shadow-sm ${cardBg}`}>
               <div className={`w-20 h-20 rounded-[2rem] flex items-center justify-center text-3xl mx-auto mb-4 font-black overflow-hidden shadow-inner border-4 ${isDarkMode ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-100 text-slate-600 border-white'}`}>{currentUser?.profilePicture ? <img src={currentUser.profilePicture} className="w-full h-full object-cover" /> : currentUser?.name?.charAt(0) || 'U'}</div>
               <h3 className={`text-xl font-black leading-tight ${textMain}`}>{currentUser?.name}</h3>
               <p className="text-slate-400 font-bold text-[9px] uppercase tracking-widest mb-6">{currentUser?.email}</p>
               
               <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-4 mb-4 text-left">
                   <div className="flex justify-between items-center mb-2">
                      <p className="text-[9px] font-black text-emerald-600 uppercase">Referral Link</p>
                      <span className="text-[9px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">{referralCount} Referred</span>
                   </div>
                   <div className="flex items-center gap-2 bg-white/50 p-2 rounded-xl border border-emerald-500/10">
                      <p className="flex-1 text-[10px] font-bold text-slate-500 truncate">{currentUser?.referralCode || 'Generating...'}</p>
                      <button onClick={() => { navigator.clipboard.writeText(currentUser?.referralCode || ''); alert("Copied"); }} className="text-emerald-600 text-xs"><i className="fas fa-copy"></i></button>
                   </div>
                   <p className="text-[8px] text-slate-400 mt-2 font-medium leading-tight">Earn $1 for every friend who signs up and deposits at least $1.</p>
               </div>

               <div className="grid grid-cols-1 gap-2"><button onClick={() => !currentUser?.isFrozen && setIsEditingProfile(true)} className="py-4 rounded-2xl font-black text-[10px] bg-slate-900 text-white uppercase shadow-lg">Edit Node Details</button></div>
            </div>
            <button onClick={handleLogout} className="w-full bg-red-500/10 text-red-600 py-4 rounded-[1.5rem] font-black text-[10px] uppercase border border-red-500/20 shadow-sm">Disconnect Terminal</button>
          </div>
        )}
      </main>

      {/* Overlays */}
      {/* 7. Vault Modal */}
      {showVaultModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-[300] flex items-center justify-center p-4">
           <div className={`max-w-xs w-full p-6 rounded-[2.5rem] shadow-2xl relative animate-in zoom-in duration-300 ${isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}`}>
              <button onClick={() => setShowVaultModal(false)} className="absolute top-6 right-6 text-slate-400"><i className="fas fa-times"></i></button>
              
              <div className="text-center mb-6">
                 <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl text-white shadow-lg shadow-indigo-600/20"><i className="fas fa-vault"></i></div>
                 <h3 className="text-xl font-black uppercase tracking-tighter">Growth Vault</h3>
                 <p className="text-[9px] font-black text-indigo-500 uppercase tracking-widest">Staking Protocol</p>
              </div>

              <div className={`p-5 rounded-2xl border mb-4 relative overflow-hidden ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-100'}`}>
                  <div className="flex justify-between items-end mb-2 relative z-10">
                     <div>
                        <p className="text-[9px] font-black uppercase text-slate-400">Staked Balance</p>
                        <p className="text-2xl font-black tracking-tight text-indigo-400">${currentUser?.vaultBalance?.toFixed(2) || '0.00'}</p>
                     </div>
                     <div className="text-right">
                         <p className="text-[9px] font-black uppercase text-slate-400">Wallet Available</p>
                         <p className="text-lg font-black text-emerald-500">${currentUser?.walletBalance.toFixed(2)}</p>
                     </div>
                  </div>
                  <div className="h-1 w-full bg-slate-200/20 rounded-full overflow-hidden relative z-10 mb-2">
                      <div className="h-full bg-emerald-500 animate-pulse" style={{ width: `${Math.min(((Date.now() - new Date(currentUser?.lastInterestHarvest || currentUser?.createdAt || Date.now()).getTime()) / (24 * 60 * 60 * 1000)) * 100, 100)}%` }}></div>
                  </div>
                  <p className="text-[8px] font-bold text-slate-400 text-right">
                      Next Harvest: {(() => {
                          const last = new Date(currentUser?.lastInterestHarvest || currentUser?.createdAt || Date.now()).getTime();
                          const next = last + (24 * 60 * 60 * 1000);
                          const diff = next - Date.now();
                          const hours = Math.floor(diff / (1000 * 60 * 60));
                          const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                          return diff > 0 ? `${hours}h ${mins}m` : 'Ready to Harvest';
                      })()}
                  </p>
              </div>

              <div className="space-y-3">
                  <input type="number" placeholder="Amount ($)" value={vaultAmountInput} onChange={e => setVaultAmountInput(e.target.value)} className={`w-full p-4 rounded-xl font-black text-center text-lg outline-none border ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} />
                  <div className="grid grid-cols-2 gap-2">
                      <button onClick={handleDepositToVault} className="py-4 bg-indigo-600 text-white rounded-xl font-black text-xs uppercase shadow-lg hover:bg-indigo-700">Stake Funds</button>
                      <button onClick={handleWithdrawFromVault} className={`py-4 rounded-xl font-black text-xs uppercase border ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'}`}>Unstake</button>
                  </div>
              </div>

              <p className="text-[9px] text-slate-500 text-center leading-relaxed mt-4 px-2">
                 Staked funds earn daily interest. Unstaked funds are returned to your main wallet instantly.
              </p>
           </div>
        </div>
      )}

      {/* Transaction Chat */}
      {activeSession && activeSession.messages && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-xl z-[300] flex items-center justify-center p-4">
           <div className={`max-w-xs w-full rounded-[2.5rem] flex flex-col shadow-2xl relative animate-in slide-in-from-bottom-5 duration-300 overflow-hidden h-[90vh] ${isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}`}>
              <header className="p-6 bg-slate-950 text-white flex justify-between items-center shrink-0 border-b border-slate-800"><div><h4 className="text-xl font-black leading-none">Transaction</h4><p className="text-[9px] font-black text-emerald-400 uppercase mt-1 tracking-widest">{activeSession.type}</p></div><button onClick={() => setActiveSession(null)} className="text-slate-400 text-xl"><i className="fas fa-times-circle"></i></button></header>
              <div className={`p-4 border-b space-y-3 shrink-0 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}><div className="flex justify-between items-center"><div className="space-y-1"><p className="text-[8px] font-black text-slate-400 uppercase leading-none">Amount</p><p className="text-lg font-black">${activeSession.amount.toFixed(2)}</p></div><div className="text-right space-y-1"><p className="text-[8px] font-black text-emerald-600 uppercase leading-none">Status</p><div className="text-right"><p className="text-sm font-black text-emerald-500 leading-tight">{activeSession.status.replace(/_/g, ' ').toUpperCase()}</p></div></div></div></div>
              <div className="flex-1 overflow-y-auto p-4 scrollbar-hide space-y-3 bg-slate-100/5 dark:bg-black/20">{activeSession.messages.map((msg, i) => (<div key={i} className={`flex ${msg.senderId === currentUser?.id ? 'justify-end' : 'justify-start'} ${msg.senderId === 'system' ? 'justify-center' : ''}`}><div className={`max-w-[85%] p-3 rounded-2xl text-[10px] font-bold shadow-sm ${msg.senderId === 'system' ? 'bg-slate-800 text-slate-300 italic text-center text-[8px] uppercase tracking-tighter px-4 py-2 border border-slate-700' : msg.senderId === currentUser?.id ? 'bg-emerald-600 text-white rounded-br-none' : (isDarkMode ? 'bg-slate-800 text-white' : 'bg-white text-slate-800') + ' rounded-bl-none'}`}>{msg.text}</div></div>))}<div ref={sessionChatRef} /></div>
              <div className={`p-4 border-t space-y-4 shrink-0 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}><div className="flex gap-2"><input value={sessionChatInput} onChange={e => setSessionChatInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendSessionMessage()} placeholder="Ask Admin..." className={`flex-1 p-3 rounded-xl text-[11px] font-bold outline-none border ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} /><button onClick={handleSendSessionMessage} className="w-12 h-12 bg-slate-900 text-white rounded-xl flex items-center justify-center"><i className="fas fa-paper-plane text-xs"></i></button></div></div>
           </div>
        </div>
      )}

      {/* Notifications */}
      {showNotificationModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[200] flex items-center justify-center p-4">
           <div className={`max-w-xs w-full p-6 rounded-[2rem] shadow-2xl relative animate-in zoom-in duration-200 ${isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}`}>
              <div className="flex justify-between items-center mb-6"><h3 className="text-lg font-black uppercase tracking-tighter">Notifications</h3><button onClick={() => setShowNotificationModal(false)} className="text-slate-400"><i className="fas fa-times"></i></button></div>
              <div className="space-y-2 max-h-[60vh] overflow-y-auto scrollbar-hide">
                 {currentUser?.targetedNotifications?.map((n, i) => (<div key={i} className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-[10px] font-bold text-emerald-600">{n}</div>))}
                 {config.notifications.map((n, i) => (<div key={i} className={`p-3 border rounded-xl text-[10px] font-medium ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-100 text-slate-600'}`}>{n}</div>))}
              </div>
           </div>
        </div>
      )}

      {/* Ads */}
      {showAd && config.activeAd.isActive && (
        <div className="fixed inset-0 bg-black/90 z-[400] flex items-center justify-center p-6">
           <div className="bg-white w-full max-w-sm rounded-[2.5rem] p-8 text-center relative overflow-hidden animate-in zoom-in duration-300">
              <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-b-[50%] -mt-16"></div>
              <button onClick={() => setShowAd(false)} className="absolute top-4 right-4 text-white/50 hover:text-white z-10"><i className="fas fa-times text-xl"></i></button>
              <div className="relative z-10 mt-8">
                 <div className="w-20 h-20 bg-white rounded-2xl shadow-xl flex items-center justify-center mx-auto mb-4 text-3xl text-purple-600 rotate-12"><i className="fas fa-gift"></i></div>
                 <h2 className="text-2xl font-black text-slate-900 mb-2">{config.activeAd.title}</h2>
                 <p className="text-sm text-slate-500 font-medium mb-6 leading-relaxed">{config.activeAd.content}</p>
                 <button onClick={() => { setShowAd(false); setShowTopupModal(true); }} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase shadow-xl hover:scale-105 transition-transform">{config.activeAd.ctaText}</button>
              </div>
           </div>
        </div>
      )}

      {/* Edit Profile */}
      {isEditingProfile && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[200] flex items-center justify-center p-4">
           <div className={`max-w-xs w-full p-6 rounded-[2rem] shadow-2xl relative ${isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}`}>
              <button onClick={() => setIsEditingProfile(false)} className="absolute top-6 right-6 text-slate-400"><i className="fas fa-times"></i></button>
              <h3 className="text-xl font-black mb-6 uppercase tracking-tighter">Edit Node</h3>
              <div className="space-y-3">
                 <div className="flex justify-center mb-4"><button onClick={() => handleScreenshotUpload(setEditProfilePic)} className="w-20 h-20 rounded-full bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden">{editProfilePic ? <img src={editProfilePic} className="w-full h-full object-cover" /> : <i className="fas fa-camera text-slate-400"></i>}</button></div>
                 <input placeholder="Name" value={editName} onChange={e => setEditName(e.target.value)} className={`w-full p-3 rounded-xl text-xs font-bold border outline-none ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`} />
                 <input placeholder="Email" value={editEmail} onChange={e => setEditEmail(e.target.value)} className={`w-full p-3 rounded-xl text-xs font-bold border outline-none ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`} />
                 <input placeholder="Password" value={editPassword} onChange={e => setEditPassword(e.target.value)} className={`w-full p-3 rounded-xl text-xs font-bold border outline-none ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`} />
                 <button onClick={handleUpdateProfile} className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-black text-xs uppercase shadow-xl mt-2">Save Changes</button>
              </div>
           </div>
        </div>
      )}

      {/* Create Task */}
      {isCreateTaskModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[200] flex items-center justify-center p-4">
           <div className={`max-w-xs w-full p-6 rounded-[2rem] shadow-2xl relative ${isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}`}>
              <button onClick={() => setIsCreateTaskModalOpen(false)} className="absolute top-6 right-6 text-slate-400"><i className="fas fa-times"></i></button>
              <h3 className="text-xl font-black mb-1 uppercase tracking-tighter">Deploy Mission</h3>
              <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-6">Setup Campaign</p>
              <div className="space-y-3">
                 <input placeholder="Mission Title" value={newTaskTitle} onChange={e => setNewTaskTitle(e.target.value)} className={`w-full p-3 rounded-xl text-xs font-bold border outline-none ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`} />
                 <textarea placeholder="Instructions..." value={newTaskDesc} onChange={e => setNewTaskDesc(e.target.value)} className={`w-full p-3 rounded-xl text-xs font-bold border outline-none h-20 resize-none ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`} />
                 <input placeholder="Target Link" value={newTaskLink} onChange={e => setNewTaskLink(e.target.value)} className={`w-full p-3 rounded-xl text-xs font-bold border outline-none ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`} />
                 <div className="grid grid-cols-2 gap-3">
                    <div><label className="text-[8px] font-black uppercase ml-1 opacity-50">Pay/User ($)</label><input type="number" step="0.01" value={newTaskReward} onChange={e => setNewTaskReward(parseFloat(e.target.value))} className={`w-full p-3 rounded-xl text-xs font-bold border outline-none ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`} /></div>
                    <div><label className="text-[8px] font-black uppercase ml-1 opacity-50">Users</label><input type="number" value={newTaskCount} onChange={e => setNewTaskCount(parseInt(e.target.value))} className={`w-full p-3 rounded-xl text-xs font-bold border outline-none ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-200'}`} /></div>
                 </div>
                 <div className="p-3 bg-emerald-500/10 rounded-xl flex justify-between items-center"><span className="text-[10px] font-black uppercase text-emerald-600">Total Cost</span><span className="text-lg font-black text-emerald-600">${(newTaskCount * newTaskReward).toFixed(2)}</span></div>
                 <button onClick={handleCreateOffer} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black text-xs uppercase shadow-xl mt-2">Launch Campaign</button>
              </div>
           </div>
        </div>
      )}

      {/* Creator Activation */}
      {isCreatorRegModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[200] flex items-center justify-center p-4">
           <div className={`max-w-xs w-full p-8 rounded-[2.5rem] shadow-2xl relative text-center ${isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}`}>
              <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl text-white shadow-lg"><i className="fas fa-check"></i></div>
              <h3 className="text-xl font-black mb-2">Confirm Activation</h3>
              <p className="text-xs text-slate-400 mb-6">Activate your node to deploy tasks. This enables the Creator Hub tools.</p>
              <div className="flex gap-2">
                 <button onClick={() => setIsCreatorRegModalOpen(false)} className="flex-1 py-3 rounded-xl font-bold text-xs uppercase bg-slate-200 text-slate-500">Cancel</button>
                 <button onClick={handleCreatorRegSubmit} className="flex-1 py-3 rounded-xl font-black text-xs uppercase bg-blue-600 text-white shadow-lg">Activate</button>
              </div>
           </div>
        </div>
      )}

      {/* Existing Modals: Withdrawal, Topup, Task Details, Task Submit, Support - reused from previous state logic */}
      {showWithdrawalModal && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-[200] flex items-center justify-center p-4">
            <div className={`max-w-[320px] w-full p-6 rounded-[2rem] shadow-2xl relative animate-in zoom-in duration-300 ${isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}`}>
                <button onClick={() => setShowWithdrawalModal(false)} className="absolute top-5 right-5 text-slate-400"><i className="fas fa-times"></i></button>
                <h3 className="text-lg font-black mb-1 uppercase tracking-tighter">Liquidate Assets</h3>
                <p className="text-[8px] font-black text-blue-500 uppercase tracking-widest mb-5">Admin Direct Withdrawal</p>
                <div className="space-y-3">
                     <div><label className="text-[8px] font-black uppercase text-slate-400 ml-1 mb-1 block">Network</label><div className="grid grid-cols-2 gap-2"><button onClick={() => setWithdrawNetwork('momo')} className={`py-2.5 rounded-xl text-[9px] font-black uppercase border transition-all ${withdrawNetwork === 'momo' ? 'bg-emerald-500/10 border-emerald-500 text-emerald-500' : 'border-slate-200 text-slate-400'}`}>MTN Momo</button><button onClick={() => setWithdrawNetwork('usdt')} className={`py-2.5 rounded-xl text-[9px] font-black uppercase border transition-all ${withdrawNetwork === 'usdt' ? 'bg-green-500/10 border-green-500 text-green-500' : 'border-slate-200 text-slate-400'}`}>USDT (Celo)</button></div></div>
                     <div className="space-y-2"><input placeholder={withdrawNetwork === 'momo' ? "Phone Number" : "Wallet Address"} value={withdrawAddress} onChange={e => setWithdrawAddress(e.target.value)} className={`w-full p-2.5 rounded-xl text-xs font-bold border outline-none ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} /><input placeholder="Account Name / Owner" value={withdrawName} onChange={e => setWithdrawName(e.target.value)} className={`w-full p-2.5 rounded-xl text-xs font-bold border outline-none ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} /></div>
                     <div className="space-y-1"><label className="text-[8px] font-black uppercase text-slate-400 ml-1">Withdraw Amount ($)</label><input type="number" value={withdrawAmount} onChange={e => setWithdrawAmount(e.target.value)} className={`w-full p-3 rounded-2xl font-black text-lg text-center outline-none border-2 focus:border-blue-500 transition-all ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} /></div>
                     <div className={`p-3 rounded-2xl space-y-1 text-center ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}><p className="text-[8px] font-black text-slate-400 uppercase">You Receive (Net)</p><p className="text-xl font-black text-emerald-500">GH₵ {withdrawalCalcs.ghs.toFixed(2)}</p><div className="flex justify-center gap-2 text-[8px] font-bold text-slate-500 mt-1"><span>Fee: ${withdrawalCalcs.fee.toFixed(2)} (5%)</span><span>•</span><span>Net: ${withdrawalCalcs.net.toFixed(2)}</span></div></div>
                     <button onClick={handleWithdrawalSubmit} className="w-full bg-slate-900 text-white py-3.5 rounded-2xl font-black text-xs uppercase shadow-xl hover:bg-black transition-all">Submit Request</button>
                </div>
            </div>
        </div>
      )}

      {showTopupModal && <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-[200] flex items-center justify-center p-4"><div className={`max-w-xs w-full p-8 rounded-[2.5rem] shadow-2xl relative animate-in zoom-in duration-300 ${isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}`}><button onClick={() => setShowTopupModal(false)} className="absolute top-6 right-6 text-slate-400"><i className="fas fa-times"></i></button><h3 className="text-xl font-black mb-1 uppercase tracking-tighter">Top Up Protocol</h3><p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-6 leading-none">Ratio: 1 USD = 1 Credit</p><div className="space-y-4"><div className={`p-6 rounded-3xl text-center space-y-1 shadow-inner ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}><p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Payable in GHS</p><p className="text-2xl font-black leading-none">GH₵ {depositGhs.toFixed(2)}</p></div><div className="space-y-1"><label className="text-[8px] font-black uppercase text-slate-400 ml-1">Dollar Amount ($)</label><input type="number" value={topupAmount} onChange={e => setTopupAmount(e.target.value)} className={`w-full p-4 rounded-2xl font-black text-xl text-center outline-none border-2 focus:border-blue-500 transition-all shadow-sm ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} /></div><button onClick={() => window.open(PAYSTACK_URL)} className="w-full bg-blue-600 text-white py-3 rounded-xl font-black text-[10px] uppercase shadow-lg active:scale-95 transition-all">Launch Paystack Gateway</button><button onClick={handleTopupSubmit} disabled={isVerifyingTopup} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black text-xs uppercase shadow-xl tracking-widest transition-all hover:bg-black">Commit Deposit</button></div></div></div>}
      
      {selectedTask && <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[250] flex items-center justify-center p-4"><div className={`max-w-xs w-full p-8 rounded-[2.5rem] shadow-2xl relative animate-in slide-in-from-bottom-5 ${isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}`}><button onClick={() => setSelectedTask(null)} className="absolute top-6 right-6 text-slate-400 hover:text-red-500 transition-colors"><i className="fas fa-times"></i></button><h3 className="text-xl font-black mb-1 uppercase tracking-tighter leading-tight">{selectedTask.title}</h3><p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-4 leading-none">Mission Parameters</p><div className="space-y-4"><div className={`p-4 rounded-2xl border text-[10px] font-medium leading-relaxed max-h-40 overflow-y-auto ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>{selectedTask.description}</div>{selectedTask.link && <a href={selectedTask.link} target="_blank" rel="noopener noreferrer" className="block text-center py-3 bg-emerald-500/10 text-emerald-600 rounded-xl text-[10px] font-black uppercase border border-emerald-500/20 transition-colors hover:bg-emerald-500/20">Execute External Node <i className="fas fa-external-link-alt ml-1 text-[8px]"></i></a>}<div className="flex flex-col gap-2">{!registeredTaskIds.includes(selectedTask.id) ? <button onClick={() => { handleTaskAction(selectedTask.id); setSelectedTask(null); }} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black text-xs uppercase shadow-xl active:scale-95 transition-all">Engage Mission (${selectedTask.reward.toFixed(2)})</button> : submissions.some(s => s.taskId === selectedTask.id && s.userId === currentUser?.id) ? <div className="w-full bg-emerald-500/10 text-emerald-600 py-4 rounded-2xl font-black text-xs uppercase text-center border border-emerald-500/20">Task Protocol Complete</div> : <button onClick={() => { setTaskSubmissionId(selectedTask.id); setSelectedTask(null); }} className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-black text-xs uppercase shadow-xl active:scale-95 transition-all">Submit Verification Proof</button>}</div></div></div></div>}
      
      {taskSubmissionId && <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[300] flex items-center justify-center p-4"><div className={`max-w-xs w-full p-8 rounded-[2.5rem] shadow-2xl relative animate-in slide-in-from-bottom-5 ${isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}`}><button onClick={() => { setTaskSubmissionId(null); setTaskScreenshot(null); }} className="absolute top-6 right-6 text-slate-400"><i className="fas fa-times"></i></button><h3 className="text-xl font-black mb-1 uppercase tracking-tighter">Submit Proof</h3><p className="text-[9px] font-black text-blue-600 uppercase tracking-widest mb-6">Verify Mission Completion</p><div className="space-y-4"><button onClick={() => handleScreenshotUpload(setTaskScreenshot)} className={`w-full h-32 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-1 overflow-hidden transition-all ${taskScreenshot ? 'bg-emerald-500/10 border-emerald-500 text-emerald-600' : 'bg-slate-100 border-slate-300 text-slate-400'}`}>{taskScreenshot ? <img src={taskScreenshot} className="w-full h-full object-cover" /> : <><i className="fas fa-camera text-xl"></i><span className="text-[8px] font-black uppercase">CAPTURE PROOF</span></>}</button><button onClick={handleTaskSubmitScreenshot} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black text-xs uppercase shadow-xl tracking-widest">Transmit Proof</button></div></div></div>}

      {/* Support Modals & Navigation */}
      {view !== 'auth' && view !== 'onboarding' && <button onClick={() => setIsSupportOpen(true)} className="fixed bottom-24 right-6 w-14 h-14 bg-emerald-600 text-white rounded-full shadow-2xl flex items-center justify-center z-40 border-2 border-white hover:scale-110 active:scale-90 transition-all"><i className="fas fa-robot text-xl"></i><span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-white animate-pulse"></span></button>}
      {isSupportOpen && <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[200] flex items-center justify-center p-4"><div className={`max-w-xs w-full rounded-[2.5rem] flex flex-col shadow-2xl relative animate-in zoom-in duration-300 overflow-hidden h-[80vh] ${isDarkMode ? 'bg-slate-900' : 'bg-white'}`}><header className="p-6 bg-slate-900 text-white flex justify-between items-center shrink-0"><div><h4 className="text-xl font-black leading-none">Support Hub</h4><p className="text-[9px] font-black text-blue-400 uppercase mt-1 tracking-widest">Neural Link Active</p></div><button onClick={() => setIsSupportOpen(false)} className="text-slate-400"><i className="fas fa-times"></i></button></header><div className={`flex p-1 shrink-0 ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}><button onClick={() => setSupportTab('ai')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black uppercase transition-all ${supportTab === 'ai' ? (isDarkMode ? 'bg-slate-700 text-white' : 'bg-white text-slate-900 shadow-sm') : 'text-slate-500'}`}>AI Assistant</button><button onClick={() => setSupportTab('admin')} className={`flex-1 py-3 rounded-2xl text-[10px] font-black uppercase transition-all ${supportTab === 'admin' ? (isDarkMode ? 'bg-slate-700 text-white' : 'bg-white text-slate-900 shadow-sm') : 'text-slate-500'}`}>Admin Direct</button></div><div className="flex-1 overflow-y-auto p-4 scrollbar-hide">{supportTab === 'ai' ? <div className="flex flex-col gap-3">{aiMessages.map((m, i) => (<div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[85%] p-4 rounded-2xl text-[10px] font-bold shadow-sm ${m.role === 'user' ? 'bg-blue-600 text-white shadow-blue-500/20' : (isDarkMode ? 'bg-slate-800 text-white' : 'bg-slate-50 text-slate-800')}`}>{m.text}</div></div>))}{aiLoading && <div className="text-[8px] font-black animate-pulse text-blue-500 ml-2 uppercase tracking-tighter">Syncing Neural Node...</div>}<div ref={chatEndRef} /></div> : <div className="space-y-4 pt-2"><input placeholder="Issue Subject" value={adminSubject} onChange={e => setAdminSubject(e.target.value)} className={`w-full p-4 rounded-2xl text-xs font-bold border outline-none focus:border-blue-500 ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} /><textarea placeholder="Description of protocol error..." value={adminMessage} onChange={e => setAdminMessage(e.target.value)} className={`w-full p-4 rounded-2xl text-xs font-bold h-40 border resize-none outline-none focus:border-blue-500 ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`} /><button onClick={() => { handleSendAdminComplain(); setIsSupportOpen(false); }} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black text-xs uppercase shadow-xl active:scale-95 transition-all">Transmit Message</button></div>}</div>{supportTab === 'ai' && <div className={`p-4 border-t flex gap-2 shrink-0 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}><input value={aiQuery} onChange={e => setAiQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendAiQuery()} placeholder="Ask EarnYard AI..." className={`flex-1 p-3 rounded-xl text-[11px] font-bold outline-none border focus:border-blue-400 ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-100 border-slate-200 text-slate-900'}`} /><button onClick={handleSendAiQuery} className="w-11 h-11 bg-blue-600 text-white rounded-xl flex items-center justify-center shadow-lg active:scale-90 transition-transform"><i className="fas fa-paper-plane text-xs"></i></button></div></div></div>}
      
      {/* Footer Nav */}
      <nav className={`border-t px-2 py-4 flex justify-between items-center fixed bottom-0 left-0 right-0 z-50 max-w-sm mx-auto shadow-2xl rounded-t-[2.5rem] backdrop-blur-md ${isDarkMode ? 'bg-slate-950/90 border-slate-900' : 'bg-white/90 border-slate-100'}`}>
         <NavIconButton icon="fa-house" label="Home" active={activeTab === 'home'} onClick={() => setActiveTab('home')} darkMode={isDarkMode} />
         <NavIconButton icon="fa-briefcase" label="Work" active={activeTab === 'work'} onClick={() => setActiveTab('work')} darkMode={isDarkMode} />
         <NavIconButton icon="fa-rocket" label="Hub" active={activeTab === 'hub'} onClick={() => setActiveTab('hub')} darkMode={isDarkMode} />
         <NavIconButton icon="fa-user-gear" label="Profile" active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} darkMode={isDarkMode} />
      </nav>
    </div>
  );
};

const NavIconButton = ({ icon, label, active, onClick, darkMode }: any) => (
  <button onClick={onClick} className={`flex flex-col items-center gap-1 transition-all flex-1 ${active ? 'scale-110' : 'opacity-40 hover:opacity-100'}`}>
    <i className={`fas ${icon} text-[18px] ${active ? 'text-emerald-600' : darkMode ? 'text-slate-400' : 'text-slate-400'}`}></i>
    <span className={`text-[7px] font-black uppercase tracking-widest ${active ? 'text-emerald-600' : darkMode ? 'text-slate-400' : 'text-slate-400'}`}>{label}</span>
  </button>
);

const TaskCard: React.FC<{ task: TaskOffer, registered: boolean, submitted: boolean, onClick: () => void, isFrozen?: boolean, darkMode: boolean }> = ({ task, registered, submitted, onClick, isFrozen, darkMode }) => (
  <button onClick={onClick} disabled={isFrozen} className={`w-full p-4 rounded-2xl border flex justify-between items-center shadow-sm active:scale-95 transition-all text-left group disabled:opacity-60 disabled:pointer-events-none ${darkMode ? 'bg-slate-900 border-slate-800 hover:border-emerald-900' : 'bg-white border-slate-100 hover:border-emerald-100'}`}>
     <div className="flex items-center gap-4 overflow-hidden"><div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-lg shadow-inner shrink-0 ${submitted ? 'bg-emerald-500/20 text-emerald-500' : registered ? 'bg-blue-500/20 text-blue-500' : darkMode ? 'bg-slate-800 text-slate-500' : 'bg-slate-100 text-slate-400'}`}><i className={`fas ${submitted ? 'fa-check' : registered ? 'fa-spinner fa-spin' : 'fa-play'}`}></i></div><div className="flex-1 min-w-0"><p className={`font-black text-xs truncate group-hover:text-emerald-600 transition-colors ${darkMode ? 'text-white' : 'text-slate-900'}`}>{task.title}</p><div className="flex items-center gap-2 mt-1"><span className="text-[9px] font-black text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 uppercase tracking-tight">${task.reward.toFixed(2)}</span><span className="text-[8px] font-bold text-slate-400 uppercase tracking-wide">{task.currentParticipations}/{task.maxParticipations} Nodes</span></div></div></div><i className="fas fa-chevron-right text-slate-500 text-xs ml-2"></i>
  </button>
);

export default App;
