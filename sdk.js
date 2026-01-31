(function () {
  const SUPABASE_URL = 'https://okvtotrptpeyayououex.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9rdnRvdHJwdHBleWF5b3VvdWV4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU3OTcwMzEsImV4cCI6MjA4MTM3MzAzMX0.xCXIlbxOIU2AGsJQF755hbWVOtQNdiDWhhKNwyJs4b4';

  // DEBUG MODE - set to false in production
  const DEBUG = true;
  const log = (...args) => DEBUG && console.log('[Tooltip SDK]', ...args);
  const error = (...args) => console.error('[Tooltip SDK ERROR]', ...args);

  let tooltipRules = [];
  let isMobile = false;
  let attachedElements = new WeakSet(); // Track which elements already have tooltips
  const flowTriggersAttached = new Set(); // Flow IDs that already have click/visible trigger attached
  let currentProjectId = null;

  const COMPLETED_FLOWS_KEY = 'tt_flows_completed';

  function getCompletedFlowIds(projectId) {
    try {
      const raw = localStorage.getItem(COMPLETED_FLOWS_KEY);
      const all = raw ? JSON.parse(raw) : {};
      return new Set(Array.isArray(all[projectId]) ? all[projectId] : []);
    } catch (e) {
      return new Set();
    }
  }

  function markFlowCompleted(projectId, flowId) {
    if (!projectId || !flowId) return;
    try {
      const raw = localStorage.getItem(COMPLETED_FLOWS_KEY);
      const all = raw ? JSON.parse(raw) : {};
      if (!Array.isArray(all[projectId])) all[projectId] = [];
      if (!all[projectId].includes(flowId)) {
        all[projectId].push(flowId);
        localStorage.setItem(COMPLETED_FLOWS_KEY, JSON.stringify(all));
      }
    } catch (e) {
      error('Failed to save completed flow:', e);
    }
  }

  log('SDK loaded, initializing...');

  // Wait for complete DOM load
  if (document.readyState === 'loading') {
    log('Document still loading, waiting for DOMContentLoaded...');
    document.addEventListener('DOMContentLoaded', () => {
      log('DOMContentLoaded fired');
      waitForCompleteLoad();
    });
  } else {
    log('Document already loaded');
    waitForCompleteLoad();
  }

  function waitForCompleteLoad() {
    // Wait a bit more for dynamic content (especially React/Vue apps)
    log('Waiting for dynamic content to load...');
    
    if (document.readyState === 'complete') {
      log('Document already complete, starting with delay');
      setTimeout(bootstrap, 500); // Small delay for SPAs
    } else {
      log('Waiting for window.onload...');
      window.addEventListener('load', () => {
        log('window.onload fired, starting with delay');
        setTimeout(bootstrap, 500); // Small delay after load
      });
    }
  }

  function bootstrap() {
    log('Bootstrap started');
    injectStyles();
    loadPopper().then(() => {
      log('Popper.js loaded, starting init...');
      init();
    });
  }

  function injectStyles() {
    if (document.getElementById('modern-tooltip-styles')) {
      log('Styles already injected, skipping');
      return;
    }

    log('Injecting tooltip styles...');
    const style = document.createElement('style');
    style.id = 'modern-tooltip-styles';
    style.textContent = `
      .modern-tooltip {
        position: absolute;
        z-index: 2147483647;
        display: none;
        pointer-events: auto;
        opacity: 0;
        transform: translateY(4px) scale(0.98);
        transition:
          opacity 0.18s ease-out,
          transform 0.18s ease-out,
          filter 0.18s ease-out;
        filter: drop-shadow(0 18px 45px rgba(15, 23, 42, 0.22));
      }

      .modern-tooltip.tooltip-visible {
        opacity: 1;
        transform: translateY(0) scale(1);
        filter: drop-shadow(0 22px 55px rgba(15, 23, 42, 0.26));
      }

      .tooltip-content {
        position: relative;
        max-width: 320px;
        padding: 14px 18px;
        border-radius: 16px;
        background: radial-gradient(circle at 0% 0%, rgba(56, 189, 248, 0.12), transparent 40%),
                    radial-gradient(circle at 100% 0%, rgba(129, 140, 248, 0.20), transparent 45%),
                    radial-gradient(circle at 50% 120%, rgba(236, 72, 153, 0.16), transparent 50%),
                    rgba(15, 23, 42, 0.95);
        backdrop-filter: blur(26px);
        -webkit-backdrop-filter: blur(26px);
        box-shadow:
          0 24px 60px rgba(15, 23, 42, 0.6),
          0 0 0 1px rgba(148, 163, 184, 0.24),
          inset 0 0 0 0.5px rgba(248, 250, 252, 0.03);
        color: #e5e7eb;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
        font-size: 13px;
        line-height: 1.55;
      }

      .tooltip-content::before {
        content: '';
        position: absolute;
        inset: 1px;
        border-radius: 15px;
        background:
          linear-gradient(135deg, rgba(148, 163, 184, 0.45), rgba(148, 163, 184, 0.08));
        opacity: 0.6;
        mix-blend-mode: screen;
        pointer-events: none;
      }

      .tooltip-content > div {
        position: relative;
        z-index: 1;
      }

      .tooltip-content strong {
        color: #f9fafb;
        font-weight: 600;
      }

      .tooltip-content em {
        font-style: italic;
        color: #a5b4fc;
      }

      .tooltip-content a {
        position: relative;
        color: #38bdf8;
        text-decoration: none;
        font-weight: 500;
      }

      .tooltip-content a::after {
        content: '';
        position: absolute;
        left: 0;
        bottom: -2px;
        width: 100%;
        height: 1px;
        border-radius: 999px;
        background: linear-gradient(to right, #38bdf8, #a855f7, #f97316);
        opacity: 0.6;
      }

      .tooltip-content a:hover::after {
        opacity: 1;
      }

      .tooltip-arrow {
        position: absolute;
        width: 10px;
        height: 10px;
        z-index: -1;
        filter: drop-shadow(0 8px 16px rgba(15, 23, 42, 0.65));
      }

      .tooltip-arrow::before {
        content: '';
        position: absolute;
        width: 10px;
        height: 10px;
        background: rgba(15, 23, 42, 0.97);
        transform: rotate(45deg);
        box-shadow:
          0 0 0 1px rgba(148, 163, 184, 0.35),
          inset 0 0 0 0.5px rgba(248, 250, 252, 0.06);
      }

      .modern-tooltip[data-popper-placement^="top"] .tooltip-arrow { bottom: -5px; }
      .modern-tooltip[data-popper-placement^="bottom"] .tooltip-arrow { top: -5px; }
      .modern-tooltip[data-popper-placement^="left"] .tooltip-arrow { right: -5px; }
      .modern-tooltip[data-popper-placement^="right"] .tooltip-arrow { left: -5px; }

      .tooltip-close {
        position: absolute;
        top: 8px;
        right: 8px;
        width: 24px;
        height: 24px;
        display: none;
        align-items: center;
        justify-content: center;
        border: none;
        border-radius: 999px;
        background: radial-gradient(circle at 0 0, rgba(248, 250, 252, 0.24), transparent 55%);
        color: #cbd5f5;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
        padding: 0;
        transition:
          background 0.16s ease-out,
          color 0.16s ease-out,
          transform 0.12s ease-out;
        z-index: 2;
      }

      .tooltip-close:hover {
        background: radial-gradient(circle at 0 0, rgba(248, 250, 252, 0.35), transparent 60%);
        color: #f9fafb;
        transform: translateY(-0.5px);
      }

      .tooltip-mobile-indicator {
        animation: indicatorPulse 1.8s ease-in-out infinite;
        pointer-events: auto;
        background: radial-gradient(circle at 30% 20%, #38bdf8, #2563eb);
        box-shadow:
          0 0 0 1px rgba(15, 23, 42, 0.45),
          0 10px 25px rgba(59, 130, 246, 0.9);
      }

      @keyframes indicatorPulse {
        0% {
          transform: scale(1);
          box-shadow:
            0 0 0 0 rgba(59, 130, 246, 0.8),
            0 10px 25px rgba(59, 130, 246, 0.9);
        }
        60% {
          transform: scale(1.06);
          box-shadow:
            0 0 0 12px rgba(59, 130, 246, 0),
            0 14px 34px rgba(59, 130, 246, 1);
        }
        100% {
          transform: scale(1);
          box-shadow:
            0 0 0 0 rgba(59, 130, 246, 0),
            0 10px 25px rgba(59, 130, 246, 0.9);
        }
      }

      @media (max-width: 768px) {
        .modern-tooltip[data-mobile="true"] {
          position: fixed !important;
          left: 50% !important;
          top: 50% !important;
          transform: translate(-50%, -50%) !important;
          z-index: 2147483647 !important;
        }

        .modern-tooltip[data-mobile="true"].tooltip-visible {
          transform: translate(-50%, -50%) scale(1) !important;
        }

        .modern-tooltip[data-mobile="true"] .tooltip-content {
          max-width: 88vw;
          padding: 18px 18px 14px;
          font-size: 14px;
        }

        .modern-tooltip[data-mobile="true"] .tooltip-arrow { display: none; }
        .modern-tooltip[data-mobile="true"] .tooltip-close { display: flex; }
      }

      .tooltip-video-container {
        position: relative;
        z-index: 1;
        margin-top: 12px;
        border-radius: 12px;
        overflow: hidden;
        box-shadow:
          0 20px 45px rgba(15, 23, 42, 0.85),
          0 0 0 1px rgba(148, 163, 184, 0.28);
      }

      .tooltip-content.has-video {
        max-width: 380px;
      }

      /* Light theme styles */
      .modern-tooltip[data-theme="light"] {
        filter: drop-shadow(0 18px 45px rgba(0, 0, 0, 0.12));
      }

      .modern-tooltip[data-theme="light"].tooltip-visible {
        filter: drop-shadow(0 22px 55px rgba(0, 0, 0, 0.15));
      }

      .modern-tooltip[data-theme="light"] .tooltip-content {
        background: radial-gradient(circle at 0% 0%, rgba(99, 102, 241, 0.08), transparent 40%),
                    radial-gradient(circle at 100% 0%, rgba(139, 92, 246, 0.12), transparent 45%),
                    radial-gradient(circle at 50% 120%, rgba(236, 72, 153, 0.10), transparent 50%),
                    rgba(255, 255, 255, 0.98);
        box-shadow:
          0 24px 60px rgba(0, 0, 0, 0.15),
          0 0 0 1px rgba(203, 213, 225, 0.5),
          inset 0 0 0 0.5px rgba(255, 255, 255, 0.8);
        color: #111827;
      }

      .modern-tooltip[data-theme="light"] .tooltip-content::before {
        background:
          linear-gradient(135deg, rgba(99, 102, 241, 0.15), rgba(139, 92, 246, 0.05));
        opacity: 0.4;
        mix-blend-mode: normal;
      }

      .modern-tooltip[data-theme="light"] .tooltip-content strong {
        color: #020617;
        font-weight: 600;
      }

      .modern-tooltip[data-theme="light"] .tooltip-content em {
        font-style: italic;
        color: #111827;
      }

      .modern-tooltip[data-theme="light"] .tooltip-content h1,
      .modern-tooltip[data-theme="light"] .tooltip-content h2,
      .modern-tooltip[data-theme="light"] .tooltip-content h3 {
        color: #020617;
        font-weight: 600;
      }

      .modern-tooltip[data-theme="light"] .tooltip-content a {
        color: #2563eb;
      }

      .modern-tooltip[data-theme="light"] .tooltip-arrow {
        filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.25));
      }

      .modern-tooltip[data-theme="light"] .tooltip-arrow::before {
        background: rgba(255, 255, 255, 0.98);
        box-shadow:
          0 0 0 1px rgba(203, 213, 225, 0.5),
          inset 0 0 0 0.5px rgba(255, 255, 255, 0.8);
      }

      .modern-tooltip[data-theme="light"] .tooltip-close {
        background: radial-gradient(circle at 0 0, rgba(148, 163, 184, 0.2), transparent 55%);
        color: #64748b;
      }

      .modern-tooltip[data-theme="light"] .tooltip-close:hover {
        background: radial-gradient(circle at 0 0, rgba(148, 163, 184, 0.3), transparent 60%);
        color: #020617;
      }

      .modern-tooltip[data-theme="light"] .tooltip-video-container {
        box-shadow:
          0 20px 45px rgba(0, 0, 0, 0.25),
          0 0 0 1px rgba(203, 213, 225, 0.5);
      }

      /* -------- Banner (top of page) -------- */
      .tt-banner {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        z-index: 2147483647;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 12px 16px;
        background: rgba(17, 24, 39, 0.92);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        color: #ffffff;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        box-shadow: 0 12px 30px rgba(15, 23, 42, 0.35);
        border-bottom: 1px solid rgba(148, 163, 184, 0.25);
        transform: translateY(-110%);
        transition: transform 0.18s ease-out;
      }
      .tt-banner.tt-banner--visible { transform: translateY(0); }
      .tt-banner[data-theme="light"] {
        background: rgba(255, 255, 255, 0.92);
        color: #0f172a;
        border-bottom: 1px solid rgba(15, 23, 42, 0.10);
        box-shadow: 0 12px 30px rgba(15, 23, 42, 0.18);
      }
      .tt-banner__inner {
        width: min(920px, calc(100vw - 24px));
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
      }
      .tt-banner__text {
        display: flex;
        flex-direction: column;
        gap: 2px;
        overflow: hidden;
        min-width: 0;
      }
      .tt-banner__title {
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.2px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .tt-banner__message {
        font-size: 12px;
        opacity: 0.9;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .tt-banner[data-theme="light"] .tt-banner__message { opacity: 0.8; }
      .tt-banner__cta {
        flex: 0 0 auto;
        background: #ffffff;
        color: #111827;
        border-radius: 999px;
        padding: 8px 12px;
        font-size: 12px;
        font-weight: 700;
        border: none;
        cursor: pointer;
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
      }
      .tt-banner__cta:hover { filter: brightness(0.96); }
      .tt-banner[data-theme="light"] .tt-banner__cta {
        background: #111827;
        color: #ffffff;
        box-shadow: 0 6px 16px rgba(15, 23, 42, 0.18);
      }

      /* -------- Onboarding flow (user flow steps) -------- */
      .tt-onboarding-overlay {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 2147483645;
        pointer-events: auto;
      }
      .tt-onboarding-step {
        position: absolute;
        z-index: 2147483647;
        width: 320px;
        max-width: calc(100vw - 24px);
        background: #ffffff;
        border-radius: 12px;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(0, 0, 0, 0.06);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        overflow: visible;
        pointer-events: auto;
      }
      .tt-onboarding-step-arrow {
        position: absolute;
        width: 10px;
        height: 10px;
        background: #ffffff;
        box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.06);
        border-radius: 0;
      }
      .tt-onboarding-step[data-theme="dark"] .tt-onboarding-step-arrow {
        background: #1f2937;
        box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08);
      }
      .tt-onboarding-step[data-theme="dark"] {
        background: #1f2937;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.08);
      }
      .tt-onboarding-step-content {
        padding: 16px 18px;
        position: relative;
        z-index: 0;
        background: #ffffff;
      }
      .tt-onboarding-step[data-theme="dark"] .tt-onboarding-step-content {
        background: #1f2937;
      }
      .tt-onboarding-step-sep {
        height: 1px;
        background: #e5e7f0;
        position: relative;
        z-index: 0;
      }
      .tt-onboarding-step[data-theme="dark"] .tt-onboarding-step-sep {
        background: rgba(255, 255, 255, 0.12);
      }
      .tt-onboarding-step-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 18px;
        position: relative;
        z-index: 0;
        background: #ffffff;
      }
      .tt-onboarding-step[data-theme="dark"] .tt-onboarding-step-footer {
        background: #1f2937;
      }
      .tt-onboarding-step-title {
        font-size: 18px;
        font-weight: 700;
        color: #111827;
        margin-bottom: 8px;
        line-height: 1.3;
      }
      .tt-onboarding-step[data-theme="dark"] .tt-onboarding-step-title {
        color: #f9fafb;
      }
      .tt-onboarding-step-message {
        font-size: 14px;
        line-height: 1.5;
        color: #374151;
      }
      .tt-onboarding-step[data-theme="dark"] .tt-onboarding-step-message {
        color: #e5e7eb;
      }
      .tt-onboarding-step-stepnum {
        font-size: 13px;
        color: #9ca3af;
      }
      .tt-onboarding-step-nav {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .tt-onboarding-step-prev {
        font-size: 13px;
        color: #6b7280;
        cursor: pointer;
        background: none;
        border: none;
        padding: 0;
      }
      .tt-onboarding-step-prev:hover {
        color: #111827;
      }
      .tt-onboarding-step[data-theme="dark"] .tt-onboarding-step-prev {
        color: #9ca3af;
      }
      .tt-onboarding-step[data-theme="dark"] .tt-onboarding-step-prev:hover {
        color: #f9fafb;
      }
      .tt-onboarding-step-next {
        padding: 8px 16px;
        font-size: 13px;
        font-weight: 600;
        background: #111827;
        color: #ffffff;
        border: none;
        border-radius: 8px;
        cursor: pointer;
      }
      .tt-onboarding-step-next:hover {
        filter: brightness(0.95);
      }
      .tt-onboarding-step[data-theme="dark"] .tt-onboarding-step-next {
        background: #f9fafb;
        color: #111827;
      }
      .tt-onboarding-step-skip {
        position: absolute;
        top: 8px;
        right: 8px;
        padding: 4px 10px;
        font-size: 12px;
        font-weight: 600;
        color: #6b7280;
        background: transparent;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        z-index: 2;
      }
      .tt-onboarding-step-skip:hover {
        color: #111827;
        background: rgba(0, 0, 0, 0.06);
      }
      .tt-onboarding-step[data-theme="dark"] .tt-onboarding-step-skip {
        color: #9ca3af;
      }
      .tt-onboarding-step[data-theme="dark"] .tt-onboarding-step-skip:hover {
        color: #f9fafb;
        background: rgba(255, 255, 255, 0.1);
      }
    `;
    document.head.appendChild(style);
    log('Styles injected successfully');
  }

  function loadPopper() {
    return new Promise((resolve) => {
      if (window.Popper) {
        log('Popper.js already loaded');
        return resolve();
      }
      log('Loading Popper.js from CDN...');
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/@popperjs/core@2/dist/umd/popper.min.js';
      script.async = true;
      script.onload = () => {
        log('Popper.js loaded successfully');
        resolve();
      };
      script.onerror = () => {
        error('Failed to load Popper.js');
        resolve();
      };
      document.head.appendChild(script);
    });
  }

  function isMobileDevice() {
    const mobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;
    log('Device type:', mobile ? 'Mobile' : 'Desktop');
    return mobile;
  }

  async function init() {
    log('Init started');
    
    const projectId = getProjectIdFromScriptTag();
    if (!projectId) {
      error('No project ID found');
      return;
    }
    currentProjectId = projectId;
    log('Project ID:', projectId);

    const pageData = await fetchPageData(projectId);
    log('Fetched page data:', pageData);

    // Render banners even if there are no tooltips
    if (pageData && Array.isArray(pageData.banners) && pageData.banners.length) {
      renderBanners(projectId, pageData.banners);
    }

    // Store flows for API access
    const flows = (pageData && Array.isArray(pageData.flows)) ? pageData.flows : [];
    if (flows.length) log('Flows available:', flows.length);

    // Auto-start flows with "on page load" trigger (after small delay)
    const PAGELOAD_DELAY_MS = 800;
    const completedIds = getCompletedFlowIds(projectId);
    const pageloadFlows = flows.filter(f => {
      const t = f.trigger;
      if (completedIds.has(f.id)) return false;
      return !t || (t.type === 'pageload');
    });
    if (pageloadFlows.length > 0) {
      const flowToStart = pageloadFlows[0];
      setTimeout(() => {
        runOnboardingFlow(flowToStart);
      }, PAGELOAD_DELAY_MS);
    }

    // Setup click and visible triggers for flows
    attachFlowTriggers(flows);

    tooltipRules = (pageData && Array.isArray(pageData.tooltips))
      ? pageData.tooltips.map(t => ({
          id: t.id,
          selector: t.selector,
          text: t.content,
          placement: t.placement || 'top',
          theme: t.theme || 'dark',
        }))
      : [];

    log('Fetched tooltip rules:', tooltipRules);

    isMobile = isMobileDevice();

    // Initial attachment
    if (tooltipRules && tooltipRules.length) {
      attachTooltips();
    } else {
      log('No tooltip rules found for this page');
    }

    // Setup MutationObserver to watch for dynamic content
    setupDynamicContentObserver();

    // Expose API for onboarding flows
    window.TooltipSDK = window.TooltipSDK || {};
    window.TooltipSDK.startFlow = (flowIdOrFlow) => {
      if (typeof flowIdOrFlow === 'string') {
        const flow = flows.find(f => f.id === flowIdOrFlow);
        if (flow) runOnboardingFlow(flow);
        else error('Flow not found:', flowIdOrFlow);
      } else if (flowIdOrFlow && flowIdOrFlow.steps) {
        runOnboardingFlow(flowIdOrFlow);
      }
    };
    window.TooltipSDK.stopFlow = stopOnboardingFlow;
    window.TooltipSDK.flows = flows;
    
    log('Tooltip system fully initialized');
  }

  function attachTooltips() {
    const targets = findTargets(tooltipRules);
    log('Found targets:', targets.length);
    
    if (targets.length === 0) {
      log('No elements found matching the selectors (yet)');
      return;
    }

    targets.forEach(({ element, rule }, index) => {
      // Skip if already has tooltip
      if (attachedElements.has(element)) {
        log('Element already has tooltip, skipping:', rule.selector);
        return;
      }

      log(`Attaching tooltip ${index + 1}/${targets.length} to:`, rule.selector);
      let indicator = null;
      if (isMobile) {
        indicator = addMobileIndicator(element, rule);
        log('Mobile indicator added');
      }
      createTooltip(element, rule, isMobile, indicator);
      attachedElements.add(element);
      log('Tooltip attached');
    });

    log(`Tooltips attached: ${targets.length}`);
  }

  function setupDynamicContentObserver() {
    log('Setting up MutationObserver for dynamic content...');

    const observer = new MutationObserver((mutations) => {
      let shouldReattach = false;

      for (const mutation of mutations) {
        // Check if new nodes were added
        if (mutation.addedNodes.length > 0) {
          shouldReattach = true;
          break;
        }
      }

      if (shouldReattach) {
        log('DOM changed, checking for new elements...');
        // Debounce: wait a bit before reattaching to avoid too many calls
        clearTimeout(observer.debounceTimer);
        observer.debounceTimer = setTimeout(() => {
          attachTooltips();
          if (window.TooltipSDK && Array.isArray(window.TooltipSDK.flows)) {
            attachFlowTriggers(window.TooltipSDK.flows);
          }
        }, 300);
      }
    });

    // Observe the entire document for changes
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    log('MutationObserver active - will detect dynamically added elements');
  }

  function addMobileIndicator(element, rule) {
    const indicator = document.createElement('div');
    indicator.className = 'tooltip-mobile-indicator';
    const placement = rule.placement || 'top';
    const offset = '8px';
    let positionStyles = {};

    if (placement.includes('top')) {
      positionStyles = { bottom: '100%', marginBottom: offset, left: '50%', transform: 'translateX(-50%)' };
    } else if (placement.includes('bottom')) {
      positionStyles = { top: '100%', marginTop: offset, left: '50%', transform: 'translateX(-50%)' };
    } else if (placement.includes('left')) {
      positionStyles = { right: '100%', marginRight: offset, top: '50%', transform: 'translateY(-50%)' };
    } else if (placement.includes('right')) {
      positionStyles = { left: '100%', marginLeft: offset, top: '50%', transform: 'translateY(-50%)' };
    } else {
      positionStyles = { top: '-8px', right: '-8px' };
    }

    Object.assign(indicator.style, {
      position: 'absolute',
      width: '32px',
      height: '32px',
      background: '#3b82f6',
      borderRadius: '50%',
      zIndex: '2147483647',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#fff',
      fontSize: '18px',
      fontWeight: 'bold',
      fontFamily: 'Arial, sans-serif',
      cursor: 'pointer',
      boxShadow: '0 2px 8px rgba(59, 130, 246, 0.4)',
      transition: 'transform 0.2s ease, box-shadow 0.2s ease',
      ...positionStyles
    });

    indicator.textContent = '?';

    if (window.getComputedStyle(element).position === 'static') element.style.position = 'relative';
    element.appendChild(indicator);
    return indicator;
  }

  function getProjectIdFromScriptTag() {
    if (window.TOOLTIP_PROJECT_ID) {
      log('Project ID from window.TOOLTIP_PROJECT_ID');
      return window.TOOLTIP_PROJECT_ID;
    }

    const scripts = document.querySelectorAll('script[src*="sdk.js"]');
    log('Found SDK script tags:', scripts.length);
    
    for (const script of scripts) {
      if (script.dataset.projectId) {
        log('Project ID from data-project-id attribute');
        return script.dataset.projectId;
      }
      if (script.src) {
        try {
          const url = new URL(script.src);
          const id = url.searchParams.get('id') || url.searchParams.get('project_id');
          if (id) {
            log('Project ID from URL parameter:', id);
            return id;
          }
        } catch {}
      }
    }

    const currentScript = document.currentScript;
    if (currentScript?.dataset.projectId) {
      log('Project ID from currentScript data-project-id');
      return currentScript.dataset.projectId;
    }
    if (currentScript?.src) {
      try {
        const url = new URL(currentScript.src);
        const id = url.searchParams.get('id') || url.searchParams.get('project_id');
        if (id) {
          log('Project ID from currentScript URL');
          return id;
        }
      } catch {}
    }

    return null;
  }

  function normalizePages(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.map(p => ({
      ...p,
      tooltips: Array.isArray(p?.tooltips) ? p.tooltips : [],
      banners: Array.isArray(p?.banners) ? p.banners : [],
      flows: Array.isArray(p?.flows) ? p.flows : [],
    }));
  }

  async function fetchPageData(projectId) {
    log('Fetching page data for project:', projectId);
    log('Current pathname:', window.location.pathname);
    
    try {
      const url = `${SUPABASE_URL}/rest/v1/projects?select=config&id=eq.${projectId}`;
      log('Fetching from:', url);
      
      const response = await fetch(url, { 
        headers: { 
          apikey: SUPABASE_ANON_KEY, 
          Authorization: `Bearer ${SUPABASE_ANON_KEY}` 
        } 
      });

      if (!response.ok) {
        error('Fetch failed with status:', response.status);
        return [];
      }
      
      const data = await response.json();
      log('API response:', data);
      
      if (!data.length) {
        error('No project found with this ID');
        return [];
      }
      
      if (!Array.isArray(data[0].config)) {
        error('Project config is not an array:', data[0].config);
        return { tooltips: [], banners: [], flows: [] };
      }

      const pages = normalizePages(data[0].config);
      log('Total pages configured:', pages.length);
      log('Pages:', pages);
      
      const currentPath = window.location.pathname;

      const matchingPage = pages.find(page => {
        log('Checking page:', page.path, 'against current:', currentPath);
        return page.path &&
          (currentPath === page.path || currentPath.startsWith(page.path + '/'));
      });
      
      if (!matchingPage) {
        log('No matching page found for path:', currentPath);
        log('Available paths:', pages.map(p => p.path));
        return { tooltips: [], banners: [], flows: [] };
      }

      log('Found matching page:', matchingPage.path);
      log('Tooltips on this page:', (matchingPage.tooltips || []).length);
      log('Banners on this page:', (matchingPage.banners || []).length);
      log('Flows on this page:', (matchingPage.flows || []).length);

      return {
        tooltips: Array.isArray(matchingPage.tooltips) ? matchingPage.tooltips : [],
        banners: Array.isArray(matchingPage.banners) ? matchingPage.banners : [],
        flows: Array.isArray(matchingPage.flows) ? matchingPage.flows : [],
      };
    } catch (err) {
      error('Error fetching page data:', err);
      return { tooltips: [], banners: [], flows: [] };
    }
  }

  function renderBanners(projectId, banners) {
    // For now: show the first banner for the page
    const banner = banners[0];
    if (!banner) return;

    const id = banner.id || 'banner';
    const dismissedKey = `tt_banner_dismissed_${projectId}_${id}`;
    if (sessionStorage.getItem(dismissedKey) === '1') {
      log('Banner dismissed in this session, skipping:', id);
      return;
    }

    // Remove any existing banner before showing a new one
    const existing = document.querySelector('.tt-banner');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

    const el = document.createElement('div');
    el.className = 'tt-banner';
    el.setAttribute('data-theme', banner.theme === 'light' ? 'light' : 'dark');

    const title = (banner.title || 'Announcement').toString();
    const message = (banner.message || '').toString();
    const ctaText = (banner.ctaText || 'Got it').toString();

    el.innerHTML = `
      <div class="tt-banner__inner">
        <div class="tt-banner__text">
          <div class="tt-banner__title"></div>
          <div class="tt-banner__message"></div>
        </div>
        <button type="button" class="tt-banner__cta"></button>
      </div>
    `;

    el.querySelector('.tt-banner__title').textContent = title;
    el.querySelector('.tt-banner__message').textContent = message;
    el.querySelector('.tt-banner__cta').textContent = ctaText;

    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('tt-banner--visible'));

    const close = () => {
      sessionStorage.setItem(dismissedKey, '1');
      el.classList.remove('tt-banner--visible');
      setTimeout(() => {
        if (el && el.parentNode) el.parentNode.removeChild(el);
      }, 220);
    };

    el.querySelector('.tt-banner__cta').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      close();
    });
  }

  let activeFlowOverlayEl = null;
  let activeFlowTooltipEl = null;
  let activeFlowListenersAttached = false;

  function refreshFlowOverlayPosition(targetElement) {
    if (!targetElement || !activeFlowOverlayEl || !activeFlowOverlayEl.parentNode) return;
    const r = targetElement.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const bg = 'rgba(0,0,0,0.5)';
    activeFlowOverlayEl.innerHTML = '';
    activeFlowOverlayEl.style.background = 'none';
    const strips = [
      { t: 0, l: 0, w: vw, h: r.top },
      { t: r.top, l: 0, w: r.left, h: r.height },
      { t: r.top, l: r.right, w: vw - r.right, h: r.height },
      { t: r.bottom, l: 0, w: vw, h: vh - r.bottom }
    ];
    strips.forEach(s => {
      if (s.h <= 0 || s.w <= 0) return;
      const div = document.createElement('div');
      div.style.cssText = `position:fixed;left:${s.l}px;top:${s.t}px;width:${s.w}px;height:${s.h}px;background:${bg};`;
      activeFlowOverlayEl.appendChild(div);
    });
  }

  function stopOnboardingFlow() {
    if (activeFlowListenersAttached) {
      window.removeEventListener('scroll', activeFlowRefreshHandler, true);
      window.removeEventListener('resize', activeFlowRefreshHandler);
      activeFlowListenersAttached = false;
    }
    if (activeFlowOverlayEl && activeFlowOverlayEl.parentNode) {
      activeFlowOverlayEl.parentNode.removeChild(activeFlowOverlayEl);
    }
    activeFlowOverlayEl = null;
    if (activeFlowTooltipEl && activeFlowTooltipEl.parentNode) {
      activeFlowTooltipEl.parentNode.removeChild(activeFlowTooltipEl);
    }
    activeFlowTooltipEl = null;
    activeFlowRefreshHandler = null;
  }

  let activeFlowRefreshHandler = null;

  function positionFlowTooltip(targetElement, tooltipEl, placement) {
    if (!tooltipEl || !targetElement) return null;
    const rect = targetElement.getBoundingClientRect();
    const scrollX = window.scrollX || window.pageXOffset || 0;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    tooltipEl.style.visibility = 'hidden';
    tooltipEl.style.display = 'block';
    const previewRect = tooltipEl.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const offset = 8;
    const p = placement || 'top';
    let top = 0, left = 0;
    if (p === 'bottom') {
      top = rect.bottom + offset + scrollY;
      left = rect.left + scrollX + (rect.width - previewRect.width) / 2;
    } else if (p === 'left') {
      top = rect.top + scrollY + (rect.height - previewRect.height) / 2;
      left = rect.left + scrollX - previewRect.width - offset;
    } else if (p === 'right') {
      top = rect.top + scrollY + (rect.height - previewRect.height) / 2;
      left = rect.right + scrollX + offset;
    } else {
      top = rect.top + scrollY - previewRect.height - offset;
      left = rect.left + scrollX + (rect.width - previewRect.width) / 2;
    }
    const pad = 4;
    if (left < scrollX + pad) left = scrollX + pad;
    if (left + previewRect.width > scrollX + vw - pad) left = scrollX + vw - pad - previewRect.width;
    if (top < scrollY + pad) top = rect.bottom + offset + scrollY;
    if (top + previewRect.height > scrollY + vh - pad) top = scrollY + vh - pad - previewRect.height;
    tooltipEl.style.left = left + 'px';
    tooltipEl.style.top = top + 'px';
    tooltipEl.style.visibility = 'visible';

    const previewBottom = top + previewRect.height;
    const previewTop = top;
    const previewLeft = left;
    const previewRight = left + previewRect.width;
    const elTop = rect.top + scrollY;
    const elBottom = rect.bottom + scrollY;
    const elLeft = rect.left + scrollX;
    const elRight = rect.right + scrollX;
    let actualP = p;
    if (previewBottom <= elTop) actualP = 'top';
    else if (previewTop >= elBottom) actualP = 'bottom';
    else if (previewRight <= elLeft) actualP = 'left';
    else if (previewLeft >= elRight) actualP = 'right';

    const arrowEl = tooltipEl.querySelector('.tt-onboarding-step-arrow');
    if (arrowEl) {
      const halfSize = 5;
      arrowEl.style.zIndex = '-1';
      arrowEl.style.transform = 'rotate(45deg)';
      arrowEl.style.top = '';
      arrowEl.style.bottom = '';
      arrowEl.style.left = '';
      arrowEl.style.right = '';
      if (actualP === 'bottom') {
        arrowEl.style.top = -halfSize + 'px';
        arrowEl.style.left = '50%';
        arrowEl.style.transform = 'translateX(-50%) rotate(45deg)';
      } else if (actualP === 'left') {
        arrowEl.style.right = -halfSize + 'px';
        arrowEl.style.top = '50%';
        arrowEl.style.transform = 'translateY(-50%) rotate(45deg)';
      } else if (actualP === 'right') {
        arrowEl.style.left = -halfSize + 'px';
        arrowEl.style.top = '50%';
        arrowEl.style.transform = 'translateY(-50%) rotate(45deg)';
      } else {
        arrowEl.style.bottom = -halfSize + 'px';
        arrowEl.style.left = '50%';
        arrowEl.style.transform = 'translateX(-50%) rotate(45deg)';
      }
    }
    return actualP;
  }

  function runOnboardingFlow(flow) {
    if (!flow || !Array.isArray(flow.steps) || flow.steps.length === 0) {
      log('Invalid or empty flow');
      return;
    }
    if (currentProjectId && flow.id && getCompletedFlowIds(currentProjectId).has(flow.id)) {
      log('Flow already completed/skipped by user:', flow.id);
      return;
    }
    stopOnboardingFlow();

    const steps = [...flow.steps].sort((a, b) => (a.order || 0) - (b.order || 0));
    let currentStepIndex = 0;

    const overlay = document.createElement('div');
    overlay.className = 'tt-onboarding-overlay';
    overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483645;pointer-events:auto;';
    document.body.appendChild(overlay);
    activeFlowOverlayEl = overlay;

    const tooltip = document.createElement('div');
    tooltip.className = 'tt-onboarding-step';
    tooltip.style.cssText = 'position:absolute;z-index:2147483647;overflow:visible;';
    tooltip.innerHTML =
      '<button type="button" class="tt-onboarding-step-skip" aria-label="Skip tour">Skip</button>' +
      '<div class="tt-onboarding-step-arrow"></div>' +
      '<div class="tt-onboarding-step-content">' +
        '<div class="tt-onboarding-step-title"></div>' +
        '<div class="tt-onboarding-step-message"></div>' +
      '</div>' +
      '<div class="tt-onboarding-step-sep"></div>' +
      '<div class="tt-onboarding-step-footer">' +
        '<span class="tt-onboarding-step-stepnum"></span>' +
        '<div class="tt-onboarding-step-nav">' +
          '<button type="button" class="tt-onboarding-step-prev">Previous</button>' +
          '<button type="button" class="tt-onboarding-step-next">Next</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(tooltip);
    activeFlowTooltipEl = tooltip;

    const titleEl = tooltip.querySelector('.tt-onboarding-step-title');
    const messageEl = tooltip.querySelector('.tt-onboarding-step-message');
    const stepnumEl = tooltip.querySelector('.tt-onboarding-step-stepnum');
    const prevBtn = tooltip.querySelector('.tt-onboarding-step-prev');
    const nextBtn = tooltip.querySelector('.tt-onboarding-step-next');

    function goToStep(index) {
      const step = steps[index];
      if (!step) return;
      const target = smartFindElement(step.selector);
      if (!target || !target.parentNode) {
        log('Step target not found:', step.selector);
        if (index < steps.length - 1) goToStep(index + 1);
        else stopOnboardingFlow();
        return;
      }
      currentStepIndex = index;
      const theme = (step.theme === 'light' ? 'light' : 'dark');
      const title = (step.title || '').trim() || 'Step';
      const message = (step.message || '').trim() || '';
      tooltip.setAttribute('data-theme', theme);
      titleEl.textContent = title;
      messageEl.textContent = message;
      stepnumEl.textContent = (index + 1) + '/' + steps.length;

      prevBtn.style.display = index <= 0 ? 'none' : '';
      if (index >= steps.length - 1) {
        nextBtn.textContent = 'Finish';
      } else {
        nextBtn.textContent = 'Next';
      }

      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      refreshFlowOverlayPosition(target);
      positionFlowTooltip(target, tooltip, step.placement || 'top');

      if (!activeFlowListenersAttached) {
        activeFlowRefreshHandler = () => {
          const s = steps[currentStepIndex];
          if (s) {
            const t = smartFindElement(s.selector);
            if (t) refreshFlowOverlayPosition(t);
            if (t) positionFlowTooltip(t, tooltip, s.placement || 'top');
          }
        };
        window.addEventListener('scroll', activeFlowRefreshHandler, true);
        window.addEventListener('resize', activeFlowRefreshHandler);
        activeFlowListenersAttached = true;
      }
    }

    const skipBtn = tooltip.querySelector('.tt-onboarding-step-skip');
    if (skipBtn) {
      skipBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (flow.id && currentProjectId) markFlowCompleted(currentProjectId, flow.id);
        stopOnboardingFlow();
      });
    }

    prevBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (currentStepIndex > 0) goToStep(currentStepIndex - 1);
    });

    nextBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (currentStepIndex >= steps.length - 1) {
        if (flow.id && currentProjectId) markFlowCompleted(currentProjectId, flow.id);
        stopOnboardingFlow();
      } else {
        goToStep(currentStepIndex + 1);
      }
    });

    goToStep(0);
  }

  function attachFlowTriggers(flows) {
    if (!flows || !Array.isArray(flows)) return;
    flows.forEach((flow) => {
      const t = flow.trigger;
      if (!t || !t.selector || (t.type !== 'click' && t.type !== 'visible')) return;
      if (flowTriggersAttached.has(flow.id)) return;

      const el = smartFindElement(t.selector);
      if (!el || !el.parentNode) return;

      flowTriggersAttached.add(flow.id);

      if (t.type === 'click') {
        el.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          runOnboardingFlow(flow);
        }, { once: true });
        log('Flow trigger (click) attached:', flow.id, t.selector);
      } else if (t.type === 'visible') {
        const observer = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            observer.disconnect();
            runOnboardingFlow(flow);
            log('Flow trigger (visible) fired:', flow.id, t.selector);
            break;
          }
        }, { root: null, rootMargin: '0px', threshold: 0.2 });
        observer.observe(el);
        log('Flow trigger (visible) attached:', flow.id, t.selector);
      }
    });
  }

  function findTargets(rules) {
    return rules.map((rule, index) => {
      const element = smartFindElement(rule.selector);
      
      if (!element) {
        log(`Element not found (yet) for selector: "${rule.selector}"`);
      } else {
        log('✓ Found element for:', rule.selector);
      }
      
      return element ? { element, rule } : null;
    }).filter(Boolean);
  }

  function smartFindElement(selector) {
    if (!selector) return null;

    // Try as class list (space-separated classes)
    if (!/[.#\[\]\s>+~:]/.test(selector) && selector.includes(' ')) {
      const css = '.' + selector.trim().split(/\s+/).join('.');
      const el = document.querySelector(css);
      if (el) return el;
    }

    // Try as CSS selector
    try { 
      const el = document.querySelector(selector); 
      if (el) return el;
    } catch {}

    // Try exact text match
    const exactTextElements = Array.from(document.querySelectorAll('*')).filter(
      el => el.offsetParent !== null && el.textContent.trim() === selector.trim()
    );
    if (exactTextElements.length > 0) {
      return exactTextElements.sort((a, b) => a.offsetWidth * a.offsetHeight < b.offsetWidth * b.offsetHeight ? -1 : 1)[0];
    }

    // Try partial text match
    const partialTextElements = Array.from(document.querySelectorAll('*')).filter(
      el => el.offsetParent !== null && el.textContent.includes(selector)
    );
    if (partialTextElements.length > 0) {
      return partialTextElements.sort((a, b) => a.offsetWidth * a.offsetHeight < b.offsetWidth * b.offsetHeight ? -1 : 1)[0];
    }

    return null;
  }

  function parseContent(text) {
    if (!text) return { html: '', hasVideo: false, videoId: null };
    let html = text
      // Headers (must be before bold/italic to avoid conflicts)
      .replace(/^### (.+)$/gm, '<h3 style="font-size: 15px; font-weight: 600; margin: 0 0 8px 0; color: inherit;">$1</h3>')
      .replace(/^## (.+)$/gm, '<h2 style="font-size: 17px; font-weight: 600; margin: 0 0 8px 0; color: inherit;">$1</h2>')
      .replace(/^# (.+)$/gm, '<h1 style="font-size: 19px; font-weight: 600; margin: 0 0 8px 0; color: inherit;">$1</h1>')
      // Line breaks
      .replace(/\n/g, '<br>')
      // Bold
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/__(.+?)__/g, '<strong>$1</strong>')
      // Italic
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/_(.+?)_/g, '<em>$1</em>');

    const youtubeMatch = html.match(/(https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11}))/);
    let videoId = null, hasVideo = false;
    if (youtubeMatch) { 
      videoId = youtubeMatch[2]; 
      hasVideo = true; 
      html = html.replace(youtubeMatch[0], '');
    }

    html = html.replace(/(https?:\/\/(?!(?:www\.)?(?:youtube\.com|youtu\.be))[^\s<]+)/g,
      '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
    html = html.replace(/(?<!https?:\/\/)(www\.(?!youtube\.com)[^\s<]+)/g,
      '<a href="http://$1" target="_blank" rel="noopener noreferrer">$1</a>');

    return { html, hasVideo, videoId };
  }

  function createYouTubeEmbed(videoId, isMobile) {
    const container = document.createElement('div');
    container.className = 'tooltip-video-container';
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube.com/embed/${videoId}`;
    iframe.style.width = '100%';
    iframe.style.height = isMobile ? '200px' : '180px';
    iframe.style.border = 'none';
    iframe.style.display = 'block';
    iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture');
    iframe.setAttribute('allowfullscreen', 'true');
    container.appendChild(iframe);
    return container;
  }

  function buildTooltip(text, isMobile, theme) {
    theme = theme || 'dark';
    const tooltip = document.createElement('div');
    tooltip.className = 'modern-tooltip';
    tooltip.setAttribute('data-theme', theme);
    if (isMobile) tooltip.setAttribute('data-mobile', 'true');

    const content = document.createElement('div');
    content.className = 'tooltip-content';

    const { html, hasVideo, videoId } = parseContent(text);

    const textContainer = document.createElement('div');
    textContainer.innerHTML = html;
    content.appendChild(textContainer);

    if (hasVideo && videoId) {
      content.appendChild(createYouTubeEmbed(videoId, isMobile));
      content.classList.add('has-video');
    }

    if (isMobile) {
      const closeBtn = document.createElement('button');
      closeBtn.className = 'tooltip-close';
      closeBtn.innerHTML = '×';
      closeBtn.setAttribute('aria-label', 'Close tooltip');
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        tooltip.classList.remove('tooltip-visible');
        setTimeout(() => tooltip.style.display = 'none', 200);
      });
      content.appendChild(closeBtn);
    }

    const arrow = document.createElement('div');
    arrow.className = 'tooltip-arrow';
    arrow.setAttribute('data-popper-arrow', '');

    tooltip.appendChild(content);
    tooltip.appendChild(arrow);

    return tooltip;
  }

  function createTooltip(target, rule, isMobile, indicator) {
    const tooltip = buildTooltip(rule.text, isMobile, rule.theme);
    document.body.appendChild(tooltip);

    const popperInstance = Popper.createPopper(target, tooltip, {
      placement: rule.placement,
      modifiers: [
        { name: 'offset', options: { offset: [0, 8] } },
        { name: 'preventOverflow', options: { padding: 8, boundary: 'clippingParents' } },
        { name: 'flip', options: { fallbackPlacements: ['top', 'bottom', 'right', 'left'] } },
        { name: 'arrow', options: { element: tooltip.querySelector('.tooltip-arrow'), padding: 5 } }
      ],
    });

    if (isMobile) {
      setupMobileInteractions(tooltip, indicator || target);
    } else {
      setupDesktopInteractions(target, tooltip, popperInstance);
    }
  }

  function setupDesktopInteractions(target, tooltip, popperInstance) {
    let isHoveringTooltip = false;
    let hideTimeout = null;

    const show = () => {
      clearTimeout(hideTimeout);
      tooltip.style.display = 'block';
      popperInstance.update().then(() => {
        requestAnimationFrame(() => tooltip.classList.add('tooltip-visible'));
      });
    };

    const hide = () => {
      hideTimeout = setTimeout(() => {
        if (!isHoveringTooltip) {
          tooltip.classList.remove('tooltip-visible');
          setTimeout(() => tooltip.style.display = 'none', 200);
        }
      }, 100);
    };

    target.addEventListener('mouseenter', show);
    target.addEventListener('mouseleave', hide);
    tooltip.addEventListener('mouseenter', () => { isHoveringTooltip = true; clearTimeout(hideTimeout); });
    tooltip.addEventListener('mouseleave', () => { isHoveringTooltip = false; hide(); });
  }

  function setupMobileInteractions(tooltip, trigger) {
    let isOpen = false;

    const open = () => {
      tooltip.style.display = 'block';
      requestAnimationFrame(() => tooltip.classList.add('tooltip-visible'));
      isOpen = true;
    };

    const close = () => {
      tooltip.classList.remove('tooltip-visible');
      setTimeout(() => tooltip.style.display = 'none', 200);
      isOpen = false;
    };

    const handleTap = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (isOpen) close();
      else open();
    };

    trigger.addEventListener('touchstart', handleTap, { passive: false });
    trigger.addEventListener('click', handleTap, { passive: false });

    document.addEventListener('touchstart', (e) => {
      if (isOpen && !tooltip.contains(e.target) && !trigger.contains(e.target)) {
        close();
      }
    });

    document.addEventListener('click', (e) => {
      if (isOpen && !tooltip.contains(e.target) && !trigger.contains(e.target)) {
        close();
      }
    });
  }

})();