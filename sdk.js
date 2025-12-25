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
        box-shadow: 
          0 10px 25px rgba(0, 0, 0, 0.15),
          0 0 0 1px rgba(0, 0, 0, 0.05);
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

      .modern-tooltip[data-popper-placement^="top"] .tooltip-arrow {
        bottom: -4px;
      }

      .modern-tooltip[data-popper-placement^="bottom"] .tooltip-arrow {
        top: -4px;
      }

      .modern-tooltip[data-popper-placement^="left"] .tooltip-arrow {
        right: -4px;
      }

      .modern-tooltip[data-popper-placement^="right"] .tooltip-arrow {
        left: -4px;
      }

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
          inset: auto !important;
          z-index: 2147483647 !important;
        }

        .modern-tooltip[data-mobile="true"] .tooltip-content {
          max-width: 85vw;
          padding: 16px;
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
        margin-top: 10px;
        border-radius: 8px;
        overflow: hidden;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      }

      .tooltip-content.has-video {
        max-width: 360px;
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
    if (!projectId) return;

    const rules = await fetchTooltipRules(projectId);
    if (!rules || rules.length === 0) return;

    const targets = findTargets(rules);
    if (targets.length === 0) return;

    const isMobile = isMobileDevice();

    targets.forEach(({ element, rule }) => {
      let indicator = null;
      if (isMobile) indicator = addMobileIndicator(element, rule);
      createTooltip(element, rule, isMobile, indicator);
    });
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
      position: 'absolute', width: '28px', height: '28px',
      background: '#3b82f6', borderRadius: '50%', zIndex: '2147483647',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#fff', fontSize: '16px', fontWeight: 'bold',
      fontFamily: 'Arial, sans-serif', cursor: 'pointer',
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
      return [];
    }
  }

  function findTargets(rules) {
    return rules.map(rule => {
      const element = smartFindElement(rule.selector);
      return element ? { element, rule } : null;
    }).filter(Boolean);
  }

  function smartFindElement(selector) {
    if (!selector) return null;

    if (!/[.#\[\]\s>+~:]/.test(selector) && selector.includes(' ')) {
      const css = '.' + selector.trim().split(/\s+/).join('.');
      const el = document.querySelector(css);
      if (el) return el;
    }

    try { const el = document.querySelector(selector); if (el) return el; } catch {}

    const exactTextElements = Array.from(document.querySelectorAll('*')).filter(
      el => el.offsetParent !== null && el.textContent.trim() === selector.trim()
    );
    if (exactTextElements.length > 0) {
      return exactTextElements.sort((a, b) => {
        const aSize = a.offsetWidth * a.offsetHeight;
        const bSize = b.offsetWidth * b.offsetHeight;
        return aSize - bSize;
      })[0];
    }

    const partialTextElements = Array.from(document.querySelectorAll('*')).filter(
      el => el.offsetParent !== null && el.textContent.includes(selector)
    );
    if (partialTextElements.length > 0) {
      return partialTextElements.sort((a, b) => {
        const aSize = a.offsetWidth * a.offsetHeight;
        const bSize = b.offsetWidth * b.offsetHeight;
        return aSize - bSize;
      })[0];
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
      setupMobileTooltipInteractions(tooltip, popperInstance, indicator || target, isMobile);
    } else {
      setupDesktopTooltipInteractions(target, tooltip, popperInstance);
    }
  }

  function setupDesktopTooltipInteractions(target, tooltip, popperInstance) {
    let isHoveringTooltip = false;
    let hideTimeout = null;
    
    const show = () => { 
      clearTimeout(hideTimeout);
      tooltip.style.display = 'block';
      popperInstance.update().then(() => {
        requestAnimationFrame(() => {
          tooltip.classList.add('tooltip-visible');
        });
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

    const observer = new MutationObserver(() => {
      if (!document.body.contains(target)) { 
        tooltip.remove(); 
        popperInstance.destroy(); 
        observer.disconnect(); 
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function setupMobileTooltipInteractions(tooltip, popperInstance, triggerElement, isMobile) {
    let isOpen = false;
    const toggle = (e) => { 
      e.stopPropagation();
      
      if (isOpen) {
        tooltip.classList.remove('tooltip-visible');
        setTimeout(() => tooltip.style.display = 'none', 200);
      } else {
        tooltip.style.display = 'block';
        if (!isMobile) {
          popperInstance.update().then(() => {
            requestAnimationFrame(() => {
              tooltip.classList.add('tooltip-visible');
            });
          });
        } else {
          requestAnimationFrame(() => {
            tooltip.classList.add('tooltip-visible');
          });
        }
      }
      isOpen = !isOpen;
    };

    triggerElement.addEventListener('click', toggle);
    triggerElement.addEventListener('touchstart', toggle);

    document.addEventListener('click', (e) => { 
      if (isOpen && !tooltip.contains(e.target) && !triggerElement.contains(e.target)) { 
        tooltip.classList.remove('tooltip-visible');
        setTimeout(() => tooltip.style.display = 'none', 200);
        isOpen = false; 
      } 
    });

    const observer = new MutationObserver(() => { 
      if (!document.body.contains(triggerElement)) { 
        tooltip.remove(); 
        popperInstance.destroy(); 
        observer.disconnect(); 
      } 
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

})();