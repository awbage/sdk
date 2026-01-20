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
        transition: opacity 0.2s ease;
      }

      .modern-tooltip.tooltip-visible {
        opacity: 1;
      }

      .tooltip-content {
        background: rgba(255, 255, 255, 0.98);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border-radius: 12px;
        padding: 12px 16px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(0, 0, 0, 0.05);
        color: #1e293b;
        font-size: 14px;
        line-height: 1.5;
        max-width: 280px;
        position: relative;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }

      .tooltip-content::before {
        content: '';
        position: absolute;
        background: linear-gradient(135deg, rgba(102, 126, 234, 0.05), rgba(118, 75, 162, 0.05));
        border-radius: 12px;
        inset: 0;
        z-index: -1;
      }

      .tooltip-arrow {
        position: absolute;
        width: 8px;
        height: 8px;
        z-index: -1;
      }

      .tooltip-arrow::before {
        content: '';
        position: absolute;
        width: 8px;
        height: 8px;
        background: rgba(255, 255, 255, 0.98);
        transform: rotate(45deg);
        box-shadow: -2px -2px 4px rgba(0, 0, 0, 0.05);
      }

      .modern-tooltip[data-popper-placement^="top"] .tooltip-arrow { bottom: -4px; }
      .modern-tooltip[data-popper-placement^="bottom"] .tooltip-arrow { top: -4px; }
      .modern-tooltip[data-popper-placement^="left"] .tooltip-arrow { right: -4px; }
      .modern-tooltip[data-popper-placement^="right"] .tooltip-arrow { left: -4px; }

      .tooltip-close {
        position: absolute;
        top: 6px;
        right: 6px;
        background: rgba(30, 41, 59, 0.08);
        border: none;
        border-radius: 50%;
        width: 22px;
        height: 22px;
        font-size: 16px;
        color: #64748b;
        cursor: pointer;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 0;
        line-height: 1;
        transition: all 0.2s;
      }

      .tooltip-close:hover {
        background: rgba(30, 41, 59, 0.15);
        color: #1e293b;
      }

      .tooltip-mobile-indicator {
        animation: indicatorPulse 2s ease-in-out infinite;
        pointer-events: auto;
      }

      @keyframes indicatorPulse {
        0%, 100% { box-shadow: 0 2px 8px rgba(59, 130, 246, 0.4); }
        50% { box-shadow: 0 4px 16px rgba(59, 130, 246, 0.6); }
      }

      @media (max-width: 768px) {
        .modern-tooltip[data-mobile="true"] {
          position: fixed !important;
          left: 50% !important;
          top: 50% !important;
          transform: translate(-50%, -50%) !important;
          z-index: 2147483647 !important;
        }

        .modern-tooltip[data-mobile="true"] .tooltip-content {
          max-width: 85vw;
          padding: 16px;
          font-size: 15px;
        }

        .modern-tooltip[data-mobile="true"] .tooltip-arrow { display: none; }
        .modern-tooltip[data-mobile="true"] .tooltip-close { display: flex; }
      }

      .tooltip-video-container {
        margin-top: 10px;
        border-radius: 8px;
        overflow: hidden;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      }

      .tooltip-content.has-video { max-width: 360px; }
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
    log('Project ID:', projectId);

    tooltipRules = await fetchTooltipRules(projectId);
    log('Fetched rules:', tooltipRules);
    
    if (!tooltipRules || tooltipRules.length === 0) {
      log('No tooltip rules found for this page');
      return;
    }

    isMobile = isMobileDevice();

    // Initial attachment
    attachTooltips();

    // Setup MutationObserver to watch for dynamic content
    setupDynamicContentObserver();
    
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

  async function fetchTooltipRules(projectId) {
    log('Fetching tooltip rules for project:', projectId);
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
        return [];
      }

      const pages = data[0].config;
      log('Total pages configured:', pages.length);
      log('Pages:', pages);
      
      const currentPath = window.location.pathname;

      const matchingPage = pages.find(page => {
        log('Checking page:', page.path, 'against current:', currentPath);
        return page.path && page.tooltips && Array.isArray(page.tooltips) &&
          (currentPath === page.path || currentPath.startsWith(page.path + '/'));
      });
      
      if (!matchingPage) {
        log('No matching page found for path:', currentPath);
        log('Available paths:', pages.map(p => p.path));
        return [];
      }

      log('Found matching page:', matchingPage.path);
      log('Tooltips on this page:', matchingPage.tooltips.length);

      return matchingPage.tooltips.map(t => ({
        id: t.id,
        selector: t.selector,
        text: t.content,
        placement: t.placement || 'top',
      }));
    } catch (err) {
      error('Error fetching tooltip rules:', err);
      return [];
    }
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
    let html = text.replace(/\n/g, '<br>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/__(.+?)__/g, '<strong>$1</strong>')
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

  function buildTooltip(text, isMobile) {
    const tooltip = document.createElement('div');
    tooltip.className = 'modern-tooltip';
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
    const tooltip = buildTooltip(rule.text, isMobile);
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