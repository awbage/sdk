(function () {
  const SUPABASE_URL = 'https://okvtotrptpeyayououex.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9rdnRvdHJwdHBleWF5b3VvdWV4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU3OTcwMzEsImV4cCI6MjA4MTM3MzAzMX0.xCXIlbxOIU2AGsJQF755hbWVOtQNdiDWhhKNwyJs4b4';

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }

  function bootstrap() {
    injectStyles();
    loadPopper().then(init);
  }

  function injectStyles() {
    if (document.getElementById('modern-tooltip-styles')) return;
    
    const style = document.createElement('style');
    style.id = 'modern-tooltip-styles';
    style.textContent = `
      .modern-tooltip {
        position: absolute;
        z-index: 9999;
        display: none;
        pointer-events: auto;
        animation: tooltipFadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      }

      @keyframes tooltipFadeIn {
        from {
          opacity: 0;
          transform: scale(0.9) translateY(5px);
        }
        to {
          opacity: 1;
          transform: scale(1) translateY(0);
        }
      }

      .tooltip-content {
        background: rgba(255, 255, 255, 0.98);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border-radius: 16px;
        padding: 16px 20px;
        box-shadow: 
          0 20px 40px rgba(0, 0, 0, 0.15),
          0 0 0 1px rgba(0, 0, 0, 0.05),
          0 0 60px rgba(102, 126, 234, 0.2);
        color: #1e293b;
        font-size: 14px;
        line-height: 1.6;
        max-width: 320px;
        position: relative;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }

      .tooltip-content::before {
        content: '';
        position: absolute;
        background: linear-gradient(135deg, rgba(102, 126, 234, 0.08), rgba(118, 75, 162, 0.08));
        border-radius: 16px;
        inset: 0;
        z-index: -1;
      }

      .tooltip-arrow {
        position: absolute;
        width: 0;
        height: 0;
        z-index: -1;
      }

      .tooltip-arrow::before,
      .tooltip-arrow::after {
        content: '';
        position: absolute;
        border-style: solid;
      }

      /* Top placement */
      .modern-tooltip[data-popper-placement^="top"] .tooltip-arrow {
        bottom: -8px;
        left: 50%;
        transform: translateX(-50%);
      }

      .modern-tooltip[data-popper-placement^="top"] .tooltip-arrow::before {
        border-width: 10px 10px 0 10px;
        border-color: rgba(0, 0, 0, 0.08) transparent transparent transparent;
        bottom: -2px;
        left: -10px;
      }

      .modern-tooltip[data-popper-placement^="top"] .tooltip-arrow::after {
        border-width: 10px 10px 0 10px;
        border-color: rgba(255, 255, 255, 0.98) transparent transparent transparent;
        bottom: 0;
        left: -10px;
      }

      /* Bottom placement */
      .modern-tooltip[data-popper-placement^="bottom"] .tooltip-arrow {
        top: -8px;
        left: 50%;
        transform: translateX(-50%);
      }

      .modern-tooltip[data-popper-placement^="bottom"] .tooltip-arrow::before {
        border-width: 0 10px 10px 10px;
        border-color: transparent transparent rgba(0, 0, 0, 0.08) transparent;
        top: -2px;
        left: -10px;
      }

      .modern-tooltip[data-popper-placement^="bottom"] .tooltip-arrow::after {
        border-width: 0 10px 10px 10px;
        border-color: transparent transparent rgba(255, 255, 255, 0.98) transparent;
        top: 0;
        left: -10px;
      }

      /* Left placement */
      .modern-tooltip[data-popper-placement^="left"] .tooltip-arrow {
        right: -8px;
        top: 50%;
        transform: translateY(-50%);
      }

      .modern-tooltip[data-popper-placement^="left"] .tooltip-arrow::before {
        border-width: 10px 0 10px 10px;
        border-color: transparent transparent transparent rgba(0, 0, 0, 0.08);
        right: -2px;
        top: -10px;
      }

      .modern-tooltip[data-popper-placement^="left"] .tooltip-arrow::after {
        border-width: 10px 0 10px 10px;
        border-color: transparent transparent transparent rgba(255, 255, 255, 0.98);
        right: 0;
        top: -10px;
      }

      /* Right placement */
      .modern-tooltip[data-popper-placement^="right"] .tooltip-arrow {
        left: -8px;
        top: 50%;
        transform: translateY(-50%);
      }

      .modern-tooltip[data-popper-placement^="right"] .tooltip-arrow::before {
        border-width: 10px 10px 10px 0;
        border-color: transparent rgba(0, 0, 0, 0.08) transparent transparent;
        left: -2px;
        top: -10px;
      }

      .modern-tooltip[data-popper-placement^="right"] .tooltip-arrow::after {
        border-width: 10px 10px 10px 0;
        border-color: transparent rgba(255, 255, 255, 0.98) transparent transparent;
        left: 0;
        top: -10px;
      }

      .tooltip-content strong {
        color: #667eea;
        font-weight: 700;
      }

      .tooltip-content em {
        color: #64748b;
        font-style: italic;
      }

      .tooltip-content a {
        color: #667eea;
        text-decoration: none;
        border-bottom: 1px solid rgba(102, 126, 234, 0.3);
        transition: border-color 0.2s;
      }

      .tooltip-content a:hover {
        border-bottom-color: #667eea;
      }

      .tooltip-close {
        position: absolute;
        top: 8px;
        right: 8px;
        background: rgba(30, 41, 59, 0.1);
        border: none;
        border-radius: 50%;
        width: 24px;
        height: 24px;
        font-size: 18px;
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
        background: rgba(30, 41, 59, 0.2);
        color: #1e293b;
        transform: scale(1.1);
      }

      .tooltip-mobile-indicator {
        animation: indicatorPulse 2s ease-in-out infinite;
      }

      @keyframes indicatorPulse {
        0%, 100% { box-shadow: 0 2px 8px rgba(59, 130, 246, 0.4); }
        50% { box-shadow: 0 4px 16px rgba(59, 130, 246, 0.6); }
      }

      /* Mobile styles */
      @media (max-width: 768px) {
        .modern-tooltip[data-mobile="true"] {
          position: fixed !important;
          left: 50% !important;
          top: 50% !important;
          transform: translate(-50%, -50%) !important;
        }

        .modern-tooltip[data-mobile="true"] .tooltip-content {
          max-width: 90vw;
          padding: 20px;
          font-size: 15px;
        }

        .modern-tooltip[data-mobile="true"] .tooltip-arrow {
          display: none;
        }

        .modern-tooltip[data-mobile="true"] .tooltip-close {
          display: flex;
        }
      }

      .tooltip-video-container {
        margin-top: 12px;
        border-radius: 8px;
        overflow: hidden;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
      }
    `;
    document.head.appendChild(style);
  }

  function loadPopper() {
    return new Promise((resolve) => {
      if (window.Popper) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/@popperjs/core@2/dist/umd/popper.min.js';
      script.async = true;
      script.onload = resolve;
      document.head.appendChild(script);
    });
  }

  function isMobileDevice() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || 
           window.innerWidth <= 768;
  }

  async function init() {
    const projectId = getProjectIdFromScriptTag();
    if (!projectId) {
      console.warn('Tooltip SDK: project ID not found');
      return;
    }

    const rules = await fetchTooltipRules(projectId);
    if (!rules || rules.length === 0) return;

    const targets = findTargets(rules);
    if (targets.length === 0) return;

    const isMobile = isMobileDevice();

    targets.forEach(({ element, rule }) => {
      if (isMobile) addMobileIndicator(element, rule);
      createTooltip(element, rule, isMobile);
    });
  }

  function addMobileIndicator(element, rule) {
    const indicator = document.createElement('div');
    indicator.className = 'tooltip-mobile-indicator';
    const placement = rule.placement || 'top';
    const offset = '8px';
    let positionStyles = {};

    if (placement.includes('top')) positionStyles = { bottom: '100%', marginBottom: offset };
    else if (placement.includes('bottom')) positionStyles = { top: '100%', marginTop: offset };
    else if (placement.includes('left')) positionStyles = { right: '100%', marginRight: offset };
    else if (placement.includes('right')) positionStyles = { left: '100%', marginLeft: offset };
    else positionStyles = { top: '-8px', right: '-8px' };

    if (placement === 'top' || placement === 'bottom') positionStyles.right = '0';
    else if (placement === 'left' || placement === 'right') {
      positionStyles.top = '50%';
      positionStyles.transform = 'translateY(-50%)';
    }

    Object.assign(indicator.style, {
      position: 'absolute', width: '20px', height: '20px',
      background: '#3b82f6', borderRadius: '50%', zIndex: '1000',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#fff', fontSize: '12px', fontWeight: 'bold',
      fontFamily: 'Arial, sans-serif', cursor: 'pointer',
      boxShadow: '0 2px 8px rgba(59, 130, 246, 0.4)',
      transition: 'transform 0.2s ease, box-shadow 0.2s ease',
      ...positionStyles
    });

    indicator.textContent = '?';
    indicator.addEventListener('mouseenter', () => {
      indicator.style.transform = (positionStyles.transform ? positionStyles.transform + ' scale(1.1)' : 'scale(1.1)');
      indicator.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.6)';
    });
    indicator.addEventListener('mouseleave', () => {
      indicator.style.transform = positionStyles.transform || 'none';
      indicator.style.boxShadow = '0 2px 8px rgba(59, 130, 246, 0.4)';
    });

    if (window.getComputedStyle(element).position === 'static') element.style.position = 'relative';
    element.appendChild(indicator);
    return indicator;
  }

  function getProjectIdFromScriptTag() {
    if (window.TOOLTIP_PROJECT_ID) return window.TOOLTIP_PROJECT_ID;

    const scripts = document.querySelectorAll('script[src*="sdk.js"]');
    for (const script of scripts) {
      if (script.dataset.projectId) return script.dataset.projectId;
      if (script.src) {
        try {
          const url = new URL(script.src);
          const id = url.searchParams.get('id') || url.searchParams.get('project_id');
          if (id) return id;
        } catch {}
      }
    }

    const currentScript = document.currentScript;
    if (currentScript?.dataset.projectId) return currentScript.dataset.projectId;
    if (currentScript?.src) {
      try {
        const url = new URL(currentScript.src);
        return url.searchParams.get('id') || url.searchParams.get('project_id');
      } catch {}
    }

    console.error('Tooltip SDK: project ID not found');
    return null;
  }

  async function fetchTooltipRules(projectId) {
    try {
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/projects?select=config&id=eq.${projectId}`,
        {
          headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
        }
      );

      if (!response.ok) return [];
      const data = await response.json();
      if (!data.length || !Array.isArray(data[0].config)) return [];

      const pages = data[0].config;
      const currentPath = window.location.pathname;

      const matchingPage = pages.find(page =>
        page.path && page.tooltips && Array.isArray(page.tooltips) &&
        (currentPath === page.path || currentPath.startsWith(page.path + '/'))
      );
      if (!matchingPage) return [];

      return matchingPage.tooltips.map(t => ({
        id: t.id, selector: t.selector, text: t.content, placement: t.placement || 'top',
      }));
    } catch (err) {
      console.error('Tooltip SDK: failed to fetch config', err);
      return [];
    }
  }

  function findTargets(rules) {
    return rules.map(rule => {
      const element = smartFindElement(rule.selector);
      if (!element) console.warn(`Tooltip SDK: element not found for selector "${rule.selector}"`);
      return element ? { element, rule } : null;
    }).filter(Boolean);
  }

  function smartFindElement(selector) {
    if (!selector) return null;

    if (!/[.#\[\]\s>+~:]/.test(selector) && selector.includes(' ')) {
      const css = '.' + selector.trim().split(/\s+/).join('.');
      const el = document.querySelector(css);
      if (el) { console.log(`Tooltip SDK: found via class list "${css}"`); return el; }
    }

    try { const el = document.querySelector(selector); if (el) { console.log(`Tooltip SDK: found via CSS "${selector}"`); return el; } } catch {}

    const exactTextElements = Array.from(document.querySelectorAll('*')).filter(
      el => el.offsetParent !== null && el.textContent.trim() === selector.trim()
    );
    if (exactTextElements.length > 0) {
      const smallestEl = exactTextElements.sort((a, b) => {
        const aSize = a.offsetWidth * a.offsetHeight;
        const bSize = b.offsetWidth * b.offsetHeight;
        return aSize - bSize;
      })[0];
      console.log(`Tooltip SDK: found via exact text "${selector}" (smallest match)`);
      return smallestEl;
    }

    const partialTextElements = Array.from(document.querySelectorAll('*')).filter(
      el => el.offsetParent !== null && el.textContent.includes(selector)
    );
    if (partialTextElements.length > 0) {
      const smallestEl = partialTextElements.sort((a, b) => {
        const aSize = a.offsetWidth * a.offsetHeight;
        const bSize = b.offsetWidth * b.offsetHeight;
        return aSize - bSize;
      })[0];
      console.log(`Tooltip SDK: found via partial text "${selector}" (smallest match)`);
      return smallestEl;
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
      content.style.maxWidth = isMobile ? '90vw' : '400px';
    }

    if (isMobile) {
      const closeBtn = document.createElement('button');
      closeBtn.className = 'tooltip-close';
      closeBtn.innerHTML = '×';
      closeBtn.setAttribute('aria-label', 'Close tooltip');
      closeBtn.addEventListener('click', (e) => { 
        e.stopPropagation(); 
        tooltip.style.display = 'none'; 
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

  function createTooltip(target, rule, isMobile) {
    const tooltip = buildTooltip(rule.text, isMobile);
    document.body.appendChild(tooltip);

    const popperInstance = Popper.createPopper(target, tooltip, {
      placement: rule.placement,
      modifiers: [
        { name: 'offset', options: { offset: [0, 12] } },
        { name: 'preventOverflow', options: { padding: 8 } },
        { name: 'arrow', options: { element: tooltip.querySelector('.tooltip-arrow') } }
      ],
    });

    if (isMobile) setupMobileTooltipInteractions(target, tooltip, popperInstance);
    else setupDesktopTooltipInteractions(target, tooltip, popperInstance);
  }

  function setupDesktopTooltipInteractions(target, tooltip, popperInstance) {
    let isHoveringTooltip = false, hideTimeout = null;
    const show = () => { 
      clearTimeout(hideTimeout); 
      tooltip.style.display = 'block'; 
      popperInstance.update(); 
    };
    const hide = () => { 
      hideTimeout = setTimeout(() => { 
        if (!isHoveringTooltip) tooltip.style.display = 'none'; 
      }, 150); 
    };

    target.addEventListener('mouseenter', show);
    target.addEventListener('mouseleave', hide);
    tooltip.addEventListener('mouseenter', () => { 
      isHoveringTooltip = true; 
      clearTimeout(hideTimeout); 
    });
    tooltip.addEventListener('mouseleave', () => { 
      isHoveringTooltip = false; 
      hide(); 
    });

    const observer = new MutationObserver(() => {
      if (!document.body.contains(target)) { 
        tooltip.remove(); 
        popperInstance.destroy(); 
        observer.disconnect(); 
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function setupMobileTooltipInteractions(target, tooltip, popperInstance) {
    let isOpen = false;
    const toggle = (e) => { 
      e.preventDefault(); 
      e.stopPropagation(); 
      
      if (isOpen) {
        tooltip.style.display = 'none';
      } else {
        tooltip.style.display = 'block';
        popperInstance.update();
      }
      isOpen = !isOpen;
    };

    target.addEventListener('click', toggle);
    target.addEventListener('touchend', toggle);

    document.addEventListener('click', (e) => { 
      if (isOpen && !tooltip.contains(e.target) && !target.contains(e.target)) { 
        tooltip.style.display = 'none'; 
        isOpen = false; 
      } 
    });

    const observer = new MutationObserver(() => { 
      if (!document.body.contains(target)) { 
        tooltip.remove(); 
        popperInstance.destroy(); 
        observer.disconnect(); 
      } 
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

})();