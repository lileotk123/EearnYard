
import React, { useState, useRef, useEffect } from 'react';
import { User, TaskOffer, ApprovalRequest, SupportMessage, GlobalConfig, AdCampaign } from '../types';
import { ADMIN_PASSWORD } from '../constants';
import AdminBot from '../components/AdminBot';

interface AdminPortalProps {
  onExit: () => void;
  globalConfig: GlobalConfig;
  setGlobalConfig: React.Dispatch<React.SetStateAction<GlobalConfig>>;
  users: User[]; setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  approvals: ApprovalRequest[]; setApprovals: React.Dispatch<React.SetStateAction<ApprovalRequest[]>>;
  tasks: TaskOffer[]; setTasks: React.Dispatch<React.SetStateAction<TaskOffer[]>>;
  support: SupportMessage[]; setSupport: React.Dispatch<React.SetStateAction<SupportMessage[]>>;
}

const AdminPortal: React.FC<AdminPortalProps> = ({ 
  onExit, globalConfig, setGlobalConfig,
  users, setUsers,
  approvals, setApprovals, tasks, setTasks,
  support, setSupport
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passInput, setPassInput] = useState('');
  const [activeTab, setActiveTab] = useState<'insights' | 'users' | 'approvals' | 'tasks' | 'support' | 'ads'>('insights');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Quick Action States
  const [depositInputs, setDepositInputs] = useState<{[key: string]: string}>({});
  const [newBroadcast, setNewBroadcast] = useState('');
  const [editGhsDepositRate, setEditGhsDepositRate] = useState(globalConfig.ghsDepositRate);
  const [editDailyBoost, setEditDailyBoost] = useState(globalConfig.dailyInterestRate);
  
  // Modals
  const [showQuickBroadcast, setShowQuickBroadcast] = useState(false);
  const [showQuickRates, setShowQuickRates] = useState(false);

  // Task Creation
  const [newOfferTitle, setNewOfferTitle] = useState('');
  const [newOfferDesc, setNewOfferDesc] = useState('');
  const [newOfferLink, setNewOfferLink] = useState('');
  const [newOfferReward, setNewOfferReward] = useState('0.10');
  const [newOfferMax, setNewOfferMax] = useState('100');

  // Ad Management
  const [adTitle, setAdTitle] = useState(globalConfig.activeAd?.title || 'Daily Bonus');
  const [adContent, setAdContent] = useState(globalConfig.activeAd?.content || 'Earn 2% daily.');
  const [adReward, setAdReward] = useState(globalConfig.activeAd?.rewardAmount || 0);
  const [isAdActive, setIsAdActive] = useState(globalConfig.activeAd?.isActive || true);

  // Support
  const [replyText, setReplyText] = useState<{[key: string]: string}>({});
  
  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (passInput === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
    } else {
      alert("Access Denied. Incorrect Protocol Key.");
    }
  };

  const handleUpdateRates = () => {
    setGlobalConfig(prev => ({ ...prev, ghsDepositRate: editGhsDepositRate, dailyInterestRate: editDailyBoost }));
    setShowQuickRates(false);
    alert("Synced.");
  };

  const handleMaintenanceToggle = () => {
    setGlobalConfig(prev => ({ ...prev, maintenanceMode: !prev.maintenanceMode }));
  };

  const handleUpdateAd = () => {
    const newAd: AdCampaign = {
      id: 'ad-' + Date.now(),
      title: adTitle,
      content: adContent,
      ctaText: 'Top Up Now',
      rewardAmount: adReward,
      isActive: isAdActive
    };
    setGlobalConfig(prev => ({ ...prev, activeAd: newAd }));
    alert("Ad Campaign Updated & Deployed.");
  };

  const handleBroadcastSignal = () => {
    if (!newBroadcast.trim()) return;
    setGlobalConfig(prev => ({ ...prev, notifications: [newBroadcast, ...prev.notifications] }));
    setNewBroadcast('');
    setShowQuickBroadcast(false);
    alert("Transmitted.");
  };

  const executeDeposit = (userId: string) => {
    const amount = parseFloat(depositInputs[userId] || '0');
    if (isNaN(amount) || amount === 0) return alert("Please enter a valid amount (Positive to Credit, Negative to Deduct).");
    
    setUsers(prev => prev.map(u => {
        if (u.id === userId) {
            const newBalance = (u.walletBalance || 0) + amount;
            const notification = amount > 0 
                ? `Funded (1:1): +$${amount.toFixed(2)}.`
                : `Admin Adjustment: -$${Math.abs(amount).toFixed(2)}.`;
            
            return { 
                ...u, 
                walletBalance: newBalance, 
                targetedNotifications: [...(u.targetedNotifications || []), notification] 
            };
        }
        return u;
    }));
    
    setDepositInputs(prev => ({ ...prev, [userId]: '' }));
    alert(amount > 0 ? `Credited $${amount.toFixed(2)}.` : `Deducted $${Math.abs(amount).toFixed(2)}.`);
  };

  const toggleFreeze = (userId: string) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, isFrozen: !u.isFrozen } : u));
  };

  const strikeUser = (userId: string) => {
    const userToStrike = users.find(u => u.id === userId);
    if (!userToStrike) return;
    
    const confirmStrike = window.confirm(
        userToStrike.isBanned 
        ? `Reinstate node ${userToStrike.name}? Access will be restored.`
        : `Initiate protocol strike on ${userToStrike.name}? This will ban the node from the grid.`
    );

    if (confirmStrike) {
      setUsers(prev => prev.map(u => {
        if (u.id === userId) {
          return { ...u, isBanned: !u.isBanned };
        }
        return u;
      }));
      // Alert happens after state update triggers re-render conceptually, 
      // but here we just alert based on what we *are* doing.
      // We flip the logic for the alert message since we just flipped the state in the setter (async),
      // but effectively we know what we just did.
      // Actually simpler: just alert based on the *intent*.
    }
  };

  const handleApprove = (id: string) => {
    const req = approvals.find(r => r.id === id);
    if (!req) return;

    if (req.type === 'deposit') {
        setUsers(prev => {
            const newState = prev.map(u => u.id === req.userId ? { ...u, walletBalance: u.walletBalance + req.amount, targetedNotifications: [...(u.targetedNotifications || []), `Deposit Approved: $${req.amount.toFixed(2)}`] } : u);
            
            // Check Referral Logic
            if (req.amount >= 1) {
                const user = prev.find(u => u.id === req.userId);
                if (user && user.referredBy) {
                    // Find referrer
                    const referrer = prev.find(ref => ref.id === user.referredBy);
                    if (referrer) {
                        return newState.map(u => u.id === referrer.id ? { 
                            ...u, 
                            walletBalance: u.walletBalance + 1, 
                            referralEarnings: (u.referralEarnings || 0) + 1,
                            targetedNotifications: [...(u.targetedNotifications || []), `Referral Bonus: +$1.00 (Friend Deposit)`] 
                        } : u);
                    }
                }
            }
            return newState;
        });
        setApprovals(prev => prev.map(a => a.id === id ? { ...a, status: 'approved' } : a));
    } else if (req.type === 'withdrawal') {
        setUsers(prev => prev.map(u => u.id === 'admin_user' ? { ...u, walletBalance: u.walletBalance + req.amount } : u));
        setApprovals(prev => prev.map(a => a.id === id ? { ...a, status: 'completed' } : a));
    }
  };

  const handleReject = (id: string) => {
      const req = approvals.find(r => r.id === id);
      if (req && req.type === 'withdrawal') {
          setUsers(prev => prev.map(u => u.id === req.userId ? { ...u, walletBalance: u.walletBalance + req.amount } : u));
      }
      setApprovals(prev => prev.map(a => a.id === id ? { ...a, status: 'rejected' } : a));
  };

  const handleTaskCreate = () => {
      if (!newOfferTitle || !newOfferDesc) return;
      const newTask: TaskOffer = {
          id: 'T-' + Date.now(),
          title: newOfferTitle,
          description: newOfferDesc,
          reward: parseFloat(newOfferReward),
          link: newOfferLink,
          status: 'active',
          createdBy: 'admin',
          maxParticipations: parseInt(newOfferMax),
          currentParticipations: 0
      };
      setTasks(prev => [newTask, ...prev]);
      setNewOfferTitle(''); setNewOfferDesc(''); setNewOfferLink('');
      alert("Mission Deployed.");
  };

  const handleSupportReply = (ticketId: string) => {
      const reply = replyText[ticketId];
      if (!reply) return;
      setSupport(prev => prev.map(t => t.id === ticketId ? { ...t, status: 'responded', response: reply } : t));
      setReplyText(prev => ({ ...prev, [ticketId]: '' }));
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form onSubmit={handleAuth} className="w-full max-w-sm space-y-4">
           <h1 className="text-2xl font-black uppercase tracking-widest text-center text-slate-500">Admin Terminal</h1>
           <input type="password" value={passInput} onChange={e => setPassInput(e.target.value)} placeholder="Protocol Key" className="w-full bg-slate-900 border border-slate-800 rounded-xl p-4 text-center font-black tracking-[0.5em] outline-none focus:border-blue-500" />
           <button type="submit" className="w-full bg-blue-600 py-4 rounded-xl font-black text-xs uppercase shadow-lg shadow-blue-600/20">Access Grid</button>
           <button type="button" onClick={onExit} className="w-full text-slate-500 text-[10px] font-bold uppercase hover:text-white">Exit Terminal</button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans relative flex flex-col">
      <AdminBot appState={{ config: globalConfig, users, approvals, tasks }} />
      
      <header className="bg-slate-900 text-white p-4 sticky top-0 z-50 flex justify-between items-center shadow-lg">
          <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center font-black shadow-lg shadow-blue-600/20">EY</div>
              <div><h1 className="font-black text-sm uppercase tracking-wider">EarnYard</h1><p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Master Control</p></div>
          </div>
          <button onClick={onExit} className="px-4 py-2 bg-red-500/10 text-red-400 border border-red-500/20 rounded-xl text-[9px] font-black uppercase hover:bg-red-500 hover:text-white transition-colors">Logout</button>
      </header>

      <main className="flex-1 overflow-y-auto p-4 pb-24 bg-slate-50 relative scrollbar-hide">
        {activeTab === 'insights' && (
            <div className="space-y-6 max-w-4xl mx-auto">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Users</p>
                        <p className="text-3xl font-black text-slate-900 mt-1">{users.length}</p>
                    </div>
                      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Pending</p>
                        <p className="text-3xl font-black text-amber-500 mt-1">{approvals.filter(a => a.status === 'pending').length}</p>
                    </div>
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Deposit Rate</p>
                        <p className="text-3xl font-black text-emerald-500 mt-1">{globalConfig.ghsDepositRate}</p>
                    </div>
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Boost Rate</p>
                        <p className="text-3xl font-black text-blue-500 mt-1">{(globalConfig.dailyInterestRate * 100).toFixed(0)}%</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                        <h3 className="font-black text-lg mb-4">Quick Protocols</h3>
                        <div className="space-y-3">
                            <button onClick={() => setShowQuickRates(!showQuickRates)} className="w-full py-3 bg-slate-50 border border-slate-100 rounded-xl font-bold text-xs flex justify-between px-4 hover:bg-slate-100"><span>Adjust Rates</span> <i className="fas fa-chevron-right"></i></button>
                            {showQuickRates && (
                                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 animate-in slide-in-from-top-2">
                                    <div><label className="text-[9px] font-black uppercase text-slate-400">Deposit Rate (GHS)</label><input type="number" value={editGhsDepositRate} onChange={e => setEditGhsDepositRate(parseFloat(e.target.value))} className="w-full p-2 rounded-lg border text-sm font-bold" /></div>
                                    <div><label className="text-[9px] font-black uppercase text-slate-400">Daily Boost (Decimal, 0.02 = 2%)</label><input type="number" step="0.01" value={editDailyBoost} onChange={e => setEditDailyBoost(parseFloat(e.target.value))} className="w-full p-2 rounded-lg border text-sm font-bold" /></div>
                                    <button onClick={handleUpdateRates} className="w-full bg-slate-900 text-white py-2 rounded-lg text-xs font-black uppercase">Sync Rates</button>
                                </div>
                            )}
                            <button onClick={() => setShowQuickBroadcast(!showQuickBroadcast)} className="w-full py-3 bg-slate-50 border border-slate-100 rounded-xl font-bold text-xs flex justify-between px-4 hover:bg-slate-100"><span>Broadcast Signal</span> <i className="fas fa-chevron-right"></i></button>
                            {showQuickBroadcast && (
                                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 animate-in slide-in-from-top-2">
                                    <textarea value={newBroadcast} onChange={e => setNewBroadcast(e.target.value)} className="w-full p-3 rounded-lg border text-sm" placeholder="Message to all nodes..." />
                                    <button onClick={handleBroadcastSignal} className="w-full bg-blue-600 text-white py-2 rounded-lg text-xs font-black uppercase">Transmit</button>
                                </div>
                            )}
                            <button onClick={handleMaintenanceToggle} className={`w-full py-3 border rounded-xl font-bold text-xs flex justify-between px-4 ${globalConfig.maintenanceMode ? 'bg-red-500 text-white border-red-600' : 'bg-slate-50 border-slate-100 hover:bg-slate-100'}`}><span>Maintenance Mode</span> <span>{globalConfig.maintenanceMode ? 'ON' : 'OFF'}</span></button>
                        </div>
                    </div>
                    <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl relative overflow-hidden">
                          <div className="absolute -right-10 -bottom-10 text-9xl text-slate-800 opacity-50"><i className="fas fa-robot"></i></div>
                          <h3 className="font-black text-lg mb-2 relative z-10">System AI Active</h3>
                          <p className="text-xs text-slate-400 mb-4 relative z-10">YardKeeper & Comptroller protocols online.</p>
                          <div className="flex gap-2 relative z-10">
                              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-500">Monitoring Grid</span>
                          </div>
                    </div>
                </div>
            </div>
        )}

        {activeTab === 'users' && (
            <div className="space-y-4 max-w-4xl mx-auto">
                <input type="text" placeholder="Search Node ID / Email..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full p-4 rounded-2xl border border-slate-200 shadow-sm outline-none focus:border-blue-500 font-bold" />
                {users.filter(u => u.email.toLowerCase().includes(searchQuery.toLowerCase()) || u.name.toLowerCase().includes(searchQuery.toLowerCase())).map(user => (
                    <div key={user.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center font-black text-white ${user.isBanned ? 'bg-red-500' : 'bg-slate-900'}`}>{user.name.charAt(0)}</div>
                            <div>
                                <p className="font-bold text-sm flex items-center gap-2">{user.name}</p>
                                <p className="text-xs text-slate-400">{user.email}</p>
                                <div className="flex gap-2 mt-1">
                                  <span className="text-[9px] bg-slate-100 px-2 py-0.5 rounded text-slate-500 font-bold">Ref Earnings: ${user.referralEarnings || 0}</span>
                                  <span className={`text-[9px] px-2 py-0.5 rounded font-bold ${user.walletBalance < 0 ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-600'}`}>Wallet: ${user.walletBalance.toFixed(2)}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <div className="flex bg-slate-100 rounded-lg p-1">
                                <input type="number" placeholder="+/- $" value={depositInputs[user.id] || ''} onChange={e => setDepositInputs(prev => ({ ...prev, [user.id]: e.target.value }))} className="w-16 bg-transparent text-xs font-bold px-2 outline-none" />
                                <button onClick={() => executeDeposit(user.id)} className="bg-emerald-500 text-white w-8 h-8 rounded-md flex items-center justify-center hover:bg-emerald-600"><i className="fas fa-check text-xs"></i></button>
                            </div>
                            <button type="button" onClick={() => toggleFreeze(user.id)} className={`w-10 h-10 rounded-lg flex items-center justify-center text-white transition-colors shadow-sm ${user.isFrozen ? 'bg-amber-500' : 'bg-slate-200 text-slate-400 hover:bg-amber-500 hover:text-white'}`}><i className="fas fa-snowflake text-xs"></i></button>
                            <button type="button" onClick={() => strikeUser(user.id)} className={`w-10 h-10 rounded-lg flex items-center justify-center text-white transition-colors shadow-sm ${user.isBanned ? 'bg-red-600' : 'bg-slate-200 text-slate-400 hover:bg-red-500 hover:text-white'}`}><i className="fas fa-gavel text-xs"></i></button>
                        </div>
                    </div>
                ))}
            </div>
        )}

        {activeTab === 'approvals' && (
            <div className="space-y-4 max-w-4xl mx-auto">
                {approvals.filter(a => ['pending'].includes(a.status)).length === 0 && <div className="text-center py-20 text-slate-400 font-bold uppercase tracking-widest text-xs">All Clear</div>}
                {approvals.filter(a => ['pending'].includes(a.status)).map(req => (
                    <div key={req.id} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden">
                          {/* Status Indicator */}
                          <div className={`absolute top-0 right-0 px-4 py-2 rounded-bl-2xl text-[10px] font-black uppercase tracking-widest ${req.type === 'deposit' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                              {req.type}
                          </div>

                        <div className="flex justify-between items-start mb-6 mt-2">
                            <div>
                                <h4 className="font-bold text-lg">{req.userName}</h4>
                                <p className="text-xs text-slate-400">{req.userEmail}</p>
                            </div>
                            <div className="text-right pr-20"> {/* Padding right to avoid overlap with absolute label */}
                                <p className="text-3xl font-black">${req.amount.toFixed(2)}</p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase">{new Date(req.createdAt).toLocaleDateString()}</p>
                            </div>
                        </div>
                        
                        {/* Withdrawal Details */}
                        {req.type === 'withdrawal' && (
                            <div className="bg-slate-50 p-4 rounded-xl mb-4 text-xs space-y-2 border border-slate-100">
                                <div className="flex justify-between"><span className="font-bold text-slate-500">Method:</span> <span className="uppercase font-bold">{req.withdrawalMethod}</span></div>
                                <div className="flex justify-between"><span className="font-bold text-slate-500">Address/Phone:</span> <span className="font-bold">{req.withdrawalAddress}</span></div>
                                <div className="flex justify-between"><span className="font-bold text-slate-500">Name:</span> <span className="font-bold">{req.accountName}</span></div>
                                <div className="border-t pt-2 mt-2 flex justify-between text-slate-400"><span className="font-bold">Fee (5%):</span> <span>${req.feeAmount?.toFixed(2)}</span></div>
                            </div>
                        )}

                        {req.proofScreenshot && (
                            <div className="mb-4">
                                  <p className="text-[10px] font-black uppercase text-slate-400 mb-2">Proof of Transaction</p>
                                  <div className="h-32 bg-slate-100 rounded-xl overflow-hidden cursor-pointer" onClick={() => window.open(req.proofScreenshot)}><img src={req.proofScreenshot} className="w-full h-full object-cover" /></div>
                            </div>
                        )}

                        <div className="flex gap-3 pt-2">
                            <button onClick={() => handleApprove(req.id)} className={`flex-1 text-white py-4 rounded-xl font-black text-xs uppercase shadow-lg active:scale-95 transition-all ${req.type === 'deposit' ? 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20' : 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/20'}`}>
                                {req.type === 'deposit' ? 'Approve Deposit' : 'Approve & Pay (Final)'}
                            </button>
                            <button onClick={() => handleReject(req.id)} className="w-1/3 bg-slate-100 text-slate-500 py-4 rounded-xl font-black text-xs uppercase hover:bg-red-500 hover:text-white transition-all">Reject</button>
                        </div>
                    </div>
                ))}
            </div>
        )}

        {activeTab === 'tasks' && (
            <div className="space-y-6 max-w-4xl mx-auto">
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                    <h3 className="font-black text-lg mb-4">Deploy Official Mission</h3>
                    <div className="space-y-4">
                        <input placeholder="Mission Title" value={newOfferTitle} onChange={e => setNewOfferTitle(e.target.value)} className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold" />
                        <textarea placeholder="Mission Brief..." value={newOfferDesc} onChange={e => setNewOfferDesc(e.target.value)} className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold h-24 resize-none" />
                        <div className="grid grid-cols-2 gap-4">
                            <div><label className="text-[9px] font-black uppercase text-slate-400">Reward ($)</label><input type="number" value={newOfferReward} onChange={e => setNewOfferReward(e.target.value)} className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold" /></div>
                            <div><label className="text-[9px] font-black uppercase text-slate-400">Max Participants</label><input type="number" value={newOfferMax} onChange={e => setNewOfferMax(e.target.value)} className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold" /></div>
                        </div>
                        <input placeholder="Action Link (Optional)" value={newOfferLink} onChange={e => setNewOfferLink(e.target.value)} className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold" />
                        <button onClick={handleTaskCreate} className="w-full bg-slate-900 text-white py-3 rounded-xl font-black text-xs uppercase hover:bg-black shadow-lg">Deploy Mission</button>
                    </div>
                </div>
            </div>
        )}

        {activeTab === 'support' && (
            <div className="space-y-4 max-w-4xl mx-auto">
                {support.filter(s => s.status === 'pending').map(ticket => (
                    <div key={ticket.id} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                          <div className="flex justify-between mb-2">
                              <p className="font-bold text-sm">{ticket.userName}</p>
                              <p className="text-xs text-slate-400">{new Date(ticket.timestamp).toLocaleDateString()}</p>
                          </div>
                          <h4 className="font-black text-md mb-2">{ticket.subject}</h4>
                          <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-xl mb-4">{ticket.content}</p>
                          <div className="flex gap-2">
                              <input placeholder="Draft Response..." value={replyText[ticket.id] || ''} onChange={e => setReplyText(prev => ({ ...prev, [ticket.id]: e.target.value }))} className="flex-1 p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm" />
                              <button onClick={() => handleSupportReply(ticket.id)} className="px-6 bg-blue-600 text-white rounded-xl font-black text-xs uppercase hover:bg-blue-700">Reply</button>
                          </div>
                    </div>
                ))}
                {support.filter(s => s.status === 'pending').length === 0 && <div className="text-center py-20 text-slate-400 font-bold uppercase tracking-widest text-xs">No Pending Tickets</div>}
            </div>
        )}

        {activeTab === 'ads' && (
            <div className="space-y-6 max-w-4xl mx-auto">
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                    <h3 className="font-black text-lg mb-4">Active Campaign Config</h3>
                    <div className="space-y-4">
                          <div><label className="text-[9px] font-black uppercase text-slate-400">Title</label><input value={adTitle} onChange={e => setAdTitle(e.target.value)} className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold" /></div>
                          <div><label className="text-[9px] font-black uppercase text-slate-400">Content</label><textarea value={adContent} onChange={e => setAdContent(e.target.value)} className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold h-20 resize-none" /></div>
                          <div className="grid grid-cols-2 gap-4">
                              <div><label className="text-[9px] font-black uppercase text-slate-400">Reward ($)</label><input type="number" value={adReward} onChange={e => setAdReward(parseFloat(e.target.value))} className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold" /></div>
                              <div className="flex items-end"><button onClick={() => setIsAdActive(!isAdActive)} className={`w-full py-3 rounded-xl font-black text-xs uppercase border ${isAdActive ? 'bg-emerald-100 text-emerald-600 border-emerald-200' : 'bg-slate-100 text-slate-400 border-slate-200'}`}>{isAdActive ? 'Active' : 'Inactive'}</button></div>
                          </div>
                          <button onClick={handleUpdateAd} className="w-full bg-slate-900 text-white py-3 rounded-xl font-black text-xs uppercase hover:bg-black shadow-lg">Update Campaign</button>
                    </div>
                </div>
            </div>
        )}
      </main>

      <nav className="bg-white border-t border-slate-200 px-4 py-3 flex justify-between items-center sticky bottom-0 z-50 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)]">
        <AdminNavItem icon="chart-pie" label="Insights" active={activeTab === 'insights'} onClick={() => setActiveTab('insights')} />
        <AdminNavItem icon="users" label="Users" active={activeTab === 'users'} onClick={() => setActiveTab('users')} />
        <AdminNavItem icon="check-double" label="Approvals" active={activeTab === 'approvals'} onClick={() => setActiveTab('approvals')} />
        <AdminNavItem icon="list-check" label="Tasks" active={activeTab === 'tasks'} onClick={() => setActiveTab('tasks')} />
        <AdminNavItem icon="headset" label="Support" active={activeTab === 'support'} onClick={() => setActiveTab('support')} />
        <AdminNavItem icon="bullhorn" label="Ads" active={activeTab === 'ads'} onClick={() => setActiveTab('ads')} />
      </nav>
    </div>
  );
};

const AdminNavItem = ({ icon, label, active, onClick }: any) => (
  <button onClick={onClick} className={`flex flex-col items-center gap-1 transition-all flex-1 ${active ? 'text-slate-900 scale-105' : 'text-slate-400 hover:text-slate-600'}`}>
    <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${active ? 'bg-slate-100' : 'bg-transparent'}`}>
        <i className={`fas fa-${icon} text-sm`}></i>
    </div>
    <span className="text-[8px] font-black uppercase tracking-wider">{label}</span>
  </button>
);

export default AdminPortal;
