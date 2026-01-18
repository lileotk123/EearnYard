
// OFFLINE MODE: No API Keys required.
// This service simulates AI responses using local logic.

export class SupportAIService {
  async getSupportGuidance(query: string, appState: any) {
    const lowerQuery = query.toLowerCase();
    
    // Simulate network latency
    await new Promise(resolve => setTimeout(resolve, 800));

    // Keyword matching logic
    if (lowerQuery.includes('withdraw') || lowerQuery.includes('cash') || lowerQuery.includes('money')) {
        return "Liquidating Assets: You can withdraw funds via the 'Home' tab. We support Mobile Money and USDT (Celo). Note that a 5% Platform Fee applies to all withdrawals.";
    }
    if (lowerQuery.includes('deposit') || lowerQuery.includes('top') || lowerQuery.includes('fund')) {
        return "Funding Protocol: Deposits are processed at a 1:1 ratio (1 USD = 1 Credit). No fees are applied to top-ups. You can use Paystack or crypto methods.";
    }
    if (lowerQuery.includes('task') || lowerQuery.includes('earn') || lowerQuery.includes('job')) {
        return "Earning Matrix: Complete verified tasks in the 'Work' tab to earn credits. Minimum payout per task is $0.10. You also earn passive interest on funds held in your Vault.";
    }
    if (lowerQuery.includes('refer') || lowerQuery.includes('invite')) {
        return "Growth Protocol: Share your referral link found in the 'Profile' tab. You earn $1.00 for every active user who deposits at least $1.00.";
    }
    if (lowerQuery.includes('fee') || lowerQuery.includes('cost')) {
        return "Protocol Fees: Deposits are free. Withdrawals carry a 5% service fee to maintain the P2P network.";
    }
    if (lowerQuery.includes('creator') || lowerQuery.includes('ad') || lowerQuery.includes('campaign')) {
        return "Creator Hub: Activate your Creator Node to deploy tasks. This drives engagement to your own links. Minimum campaign budget is $1.00.";
    }
    if (lowerQuery.includes('ban') || lowerQuery.includes('freeze') || lowerQuery.includes('lock')) {
        return "Security Protocols: Accounts may be frozen for suspicious activity (e.g., multiple accounts). If you believe this is an error, use the Admin Direct channel.";
    }

    // Default Fallback
    return "I am the YardKeeper AI (Offline Mode). I can assist with earning, deposits, withdrawals, and account management. For complex issues, please switch to 'Admin Direct' support.";
  }

  async generateAutoResponse(supportRequest: string) {
    await new Promise(resolve => setTimeout(resolve, 500));
    return "Support Ticket Logged. Our team will review your request shortly. (System Auto-Response)";
  }
}

export class AdminAIService {
  async getAdminGuidance(query: string, appState: any) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const userCount = appState.users?.length || 0;
    const pendingCount = appState.approvals?.filter((a: any) => a.status === 'pending').length || 0;
    const activeTasks = appState.tasks?.filter((t: any) => t.status === 'active').length || 0;
    
    const lowerQuery = query.toLowerCase();
    
    let specificResponse = "";
    if (lowerQuery.includes('status') || lowerQuery.includes('report') || lowerQuery.includes('health')) {
        specificResponse = `System is operating within normal parameters. No critical anomalies detected.`;
    } else if (lowerQuery.includes('pending') || lowerQuery.includes('approval')) {
        specificResponse = `Action Required: There are ${pendingCount} pending approvals requiring immediate administrative review.`;
    } else if (lowerQuery.includes('user') || lowerQuery.includes('growth')) {
        specificResponse = `Grid Growth: Currently managing ${userCount} active nodes.`;
    } else {
        specificResponse = "Protocol Eotkzip881 is active. Grid is stable.";
    }

    return `**Comptroller Protocol (Offline)**
    
    ${specificResponse}
    
    **Grid Statistics:**
    - Active Nodes: ${userCount}
    - Pending Actions: ${pendingCount}
    - Live Tasks: ${activeTasks}
    
    *Note: Advanced Neural Analysis is disabled in this build.*`;
  }
}

export class DevAIService {
  async getDevSolutions(query: string, appState: any) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    return `**System Architect (Offline Mode)**
    
    Cannot generate live code patches without active API Link.
    
    **Manual Override Required:**
    Please check 'App.tsx' or 'AdminPortal.tsx' to implement requested changes manually.
    
    Current State:
    - Maintenance Mode: ${appState.config?.maintenanceMode ? 'ACTIVE' : 'INACTIVE'}
    - Auto-Admin: ${appState.config?.autoAdminActive ? 'ACTIVE' : 'INACTIVE'}
    `;
  }
}
