/* LLM Apps form widget, generated: sha256=688964a6f203801c0c324eb20e8e3ebec2cb2dc1cf51e2c1f5245e4f7baf6443 */
import { LLMApp } from './llmapps-sdk.js';

function resolvePageRequests(source) {
  const fetch = window.fetch;
  window.fetch = async (input, options) => {
    const request = input instanceof Request ? input : null;
    return fetch.call(window, request || new URL(input, source()).href, options);
  };
  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function openPageRequest(method, url, ...args) {
    return open.call(this, method, new URL(url, source()).href, ...args);
  };
  return () => {
    window.fetch = fetch;
    XMLHttpRequest.prototype.open = open;
  };
}

function absoluteResources(container, source) {
  const sourceOrigin = new URL(source).origin;
  const resolveResource = (value, rebase = true) => {
    const url = new URL(value, source);
    return rebase && ['http:', 'https:'].includes(url.protocol) && url.origin === window.location.origin
      ? `${sourceOrigin}${url.pathname}${url.search}${url.hash}`
      : url.href;
  };
  const selector = '[src], [href], [srcset]';
  const nodes = [...container.querySelectorAll(selector)];
  if (container.matches?.(selector)) nodes.unshift(container);
  nodes.forEach((node) => {
    ['src', 'href'].forEach((attribute) => {
      const value = node.getAttribute(attribute);
      if (value !== null && !value.startsWith('#')) {
        const resource = attribute === 'src' || ['link', 'image', 'use'].includes(node.localName);
        const absolute = resolveResource(value, resource);
        if (value !== absolute) node.setAttribute(attribute, absolute);
      }
    });
    const srcset = node.getAttribute('srcset');
    if (srcset && !srcset.includes('data:')) {
      const absolute = srcset.split(',').map((candidate) => {
        const [url, ...descriptor] = candidate.trim().split(/\s+/);
        return [resolveResource(url), ...descriptor].join(' ');
      }).join(', ');
      if (srcset !== absolute) node.setAttribute('srcset', absolute);
    }
  });
}

function absoluteImagePaths(field, source) {
  if (!field || typeof field !== 'object') return;
  if (field.fieldType === 'image') {
    if (typeof field.value === 'string' && field.value.startsWith('/')) {
      field.value = new URL(field.value, source).href;
    }
    const repoPath = field.properties?.['fd:repoPath'];
    if (typeof repoPath === 'string' && repoPath.startsWith('/')) {
      field.properties['fd:repoPath'] = new URL(repoPath, source).href;
    }
  }
  Object.values(field).forEach((value) => {
    if (value && typeof value === 'object') absoluteImagePaths(value, source);
  });
}

function trimToForm(page, form) {
  const ancestors = new Set();
  for (let node = form; node && node !== page.body; node = node.parentElement) ancestors.add(node);
  const prune = (parent) => {
    [...parent.childNodes].forEach((node) => {
      if (node === form || node.localName === 'script') return;
      if (ancestors.has(node)) prune(node);
      else node.replaceWith(...(node.querySelectorAll?.('script') || []));
    });
  };
  prune(page.body);
}

function sourceScript(original, signal, requiredOrigins, skipped) {
  const script = document.createElement('script');
  [...original.attributes].forEach(({ name, value }) => script.setAttribute(name, value));
  script.textContent = original.textContent;
  const type = (script.type || '').trim().toLowerCase();
  const javascript = !type || type === 'module' || /^(?:text|application)\/(?:java|ecma)script$/.test(type);
  if (!script.src || script.noModule || !javascript) {
    original.replaceWith(script);
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    let finished = false;
    const finish = (error) => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      signal?.removeEventListener('abort', aborted);
      if (error && (signal?.aborted || requiredOrigins.has(new URL(script.src).origin))) {
        reject(error);
      } else {
        if (error && !skipped.has(script.src)) {
          skipped.add(script.src);
          console.warn('[AEM Form Embed] Optional third-party script skipped:', script.src, error);
        }
        resolve();
      }
    };
    const aborted = () => {
      script.remove();
      finish(new Error('Source script loading was cancelled.'));
    };
    const timeout = setTimeout(() => {
      script.remove();
      finish(new Error(`Source script timed out: ${script.src}`));
    }, 30000);
    script.addEventListener('load', () => finish(), { once: true });
    script.addEventListener('error', () => finish(new Error(`Unable to load source script: ${script.src}`)), { once: true });
    signal?.addEventListener('abort', aborted, { once: true });
    original.replaceWith(script);
  });
}

export class AEMFormEmbed extends HTMLElement {
  connectedCallback() {
    if (this.started) return;
    this.started = true;
    this.lifecycle = new AbortController();
    this.dataset.status = 'loading';
    this.textContent = 'Loading form...';
    this.pageLoad = this.load().catch((error) => {
      if (this.lifecycle.signal.aborted) return;
      console.error('[AEM Form Embed]', error);
      this.dataset.status = 'error';
      document.body.classList.add('appear');
      const message = document.createElement('p');
      message.setAttribute('role', 'alert');
      message.textContent = error.message;
      this.prepend(message);
    });
  }

  measure() {
    const height = Math.ceil(this.getBoundingClientRect().height);
    this.bridge?.reportSize?.(window.innerWidth, height);
  }

  async load() {
    if (document.querySelectorAll('aem-form-embed').length !== 1) {
      throw new Error('A form page requires its own sandbox document');
    }
    const source = new URL(this.getAttribute('url'));
    if (source.protocol !== 'https:' || source.username || source.password) {
      throw new TypeError('The form page URL must use HTTPS without credentials');
    }
    this.bridge = new LLMApp({
      appInfo: { name: 'AEMFormEmbed', version: '0.1.0' },
      appCapabilities: { availableDisplayModes: ['inline'] },
    });
    for (const method of ['connect', 'reportSize']) {
      if (typeof this.bridge[method] !== 'function') {
        throw new Error(`The site's llmapps-sdk.js lacks ${method}(); update the SDK before embedding forms.`);
      }
    }
    await this.bridge.connect();
    if (this.lifecycle?.signal.aborted) {
      this.bridge.destroy?.();
      throw new Error('Form embedding was cancelled.');
    }

    this.originalWorker = window.Worker;
    this.originalHlx = window.hlx;
    this.originalLocation = window.location.href;
    window.Worker = undefined;
    this.pageUrl = source;
    this.restoreRequests = resolvePageRequests(() => this.pageUrl.href);
    this.sizeObserver = new ResizeObserver(() => this.measure());
    this.sizeObserver.observe(this);
    this.blockNavigation();
    await this.renderPage(source);
  }

  blockNavigation() {
    this.navigation = window.navigation;
    if (!this.navigation) return;
    this.navigationListener = (event) => {
      if (!event.cancelable || event.hashChange || event.navigationType === 'reload'
        || event.destination?.sameDocument || !event.destination?.url) return;
      event.preventDefault();
      console.warn('[AEM Form Embed] Blocked navigation:', event.destination.url);
    };
    this.navigation.addEventListener('navigate', this.navigationListener);
  }

  async renderPage(source) {
    const response = await fetch(source.href, {
      credentials: 'omit', redirect: 'error', signal: this.lifecycle?.signal,
    });
    if (!response.ok) throw new Error(`Unable to fetch form page: HTTP ${response.status}`);
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    if (this.lifecycle?.signal.aborted) throw new Error('Source page loading was cancelled.');
    const ccForms = [...page.querySelectorAll('form[data-cmp-is="adaptiveFormContainer"]')];
    this.coreComponents = ccForms.length > 0;
    const identity = this.getAttribute('form-id');
    if (this.coreComponents) {
      const matches = identity ? ccForms.filter((form) => form.id === identity) : ccForms;
      if (matches.length !== 1) throw new Error('Cannot select the source form: form-id must identify one CC form.');
      trimToForm(page, matches[0]);
    } else {
      if (!page.querySelector('main .form')) throw new Error('The source page does not contain a form block');
      if (!page.querySelector('main')) throw new Error('The source page does not contain main content');
    }

    // The existing iframe provides isolation; the site's scripts use its real document.
    this.pageUrl = source;
    try {
      history.replaceState(null, '', `${source.pathname}${source.search}${source.hash}`);
    } catch (error) {
      console.warn('[AEM Form Embed] Source URL could not be reflected in the sandbox history.', error);
    }
    document.documentElement.lang = page.documentElement.lang || 'en';
    document.title = page.title;
    page.querySelectorAll('base').forEach((node) => node.remove());
    absoluteResources(page, source);
    const selected = new Set();
    page.querySelectorAll('main .form pre code').forEach((code) => {
      const parsed = JSON.parse(code.textContent);
      const encoded = typeof parsed === 'string';
      const definition = encoded ? JSON.parse(parsed) : parsed;
      if (identity && definition.id === identity) selected.add(code.closest('.form'));
      absoluteImagePaths(definition, source);
      const updated = JSON.stringify(definition);
      code.textContent = encoded ? JSON.stringify(updated) : updated;
    });
    const forms = [...page.querySelectorAll('main .form')];
    if (forms.length > 1) {
      if (selected.size !== 1) {
        throw new Error('Cannot select the source form: form-id must identify one inline form definition.');
      }
      forms.filter((form) => !selected.has(form)).forEach((form) => form.remove());
    }
    const scripts = [...page.querySelectorAll('script')];
    // Configure the source code origin before the bootstrap imports any modules.
    const bootstrap = scripts.find((script) => new URL(script.src || source.href).pathname.endsWith('/scripts/aem.js'));
    if (!this.coreComponents) {
      window.hlx = { ...(window.hlx || {}), codeBasePath: bootstrap
        ? new URL('../', bootstrap.src).href.replace(/\/$/, '') : source.origin };
    }
    const codeOrigin = new URL(this.getAttribute('code-origin')
      || (!this.coreComponents && window.hlx.codeBasePath) || source.origin);
    if (codeOrigin.protocol !== 'https:' || codeOrigin.username || codeOrigin.password) {
      throw new Error('The form code origin must use HTTPS without credentials.');
    }
    const requiredOrigins = new Set([source.origin, codeOrigin.origin]);
    this.skippedScripts = new Set();
    if (this.coreComponents) {
      // CC reads parent.document; shadow only after the SDK captured and connected to the real host.
      this.originalParent = window.parent;
      this.parentDescriptor = Object.getOwnPropertyDescriptor(window, 'parent');
      try {
        window.parent = window;
        this.parentOverridden = window.parent === window;
      } catch (error) {
        console.warn('[AEM Form Embed] CC parent isolation could not be applied.', error);
      }
      if (!this.parentOverridden) throw new Error('CC forms require a writable sandbox window.parent.');
    }
    this.pageHead = new Set(page.head.childNodes);
    this.headResources = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => this.pageHead.add(node));
      });
    });
    this.headResources.observe(document.head, { childList: true });
    document.head.append(...page.head.childNodes);
    [...page.body.attributes].forEach(({ name, value }) => document.body.setAttribute(name, value));
    this.replaceChildren(...page.body.childNodes);
    this.style.display = 'block';
    if (!this.coreComponents) {
      // An EDS form block page keeps its sections for the site's own scripts to decorate; hide what
      // follows the form (later blocks and sections, footer). The header and content above it stay.
      const formOnly = document.createElement('style');
      formOnly.textContent = 'aem-form-embed footer,'
        + ' aem-form-embed main > div:has(.form) ~ div,'
        + ' aem-form-embed main > div:has(.form) > .form ~ *,'
        + ' aem-form-embed main > div:has(.form) > :has(.form) ~ * { display: none !important; }';
      this.prepend(formOnly);
    }
    this.resources = new MutationObserver(() => absoluteResources(this, source));
    this.resources.observe(this, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'srcset', 'href'],
    });
    for (const script of scripts) {
      // Preserve source order; never add a second form renderer or page bootstrap.
      // eslint-disable-next-line no-await-in-loop
      await sourceScript(script, this.lifecycle?.signal, requiredOrigins, this.skippedScripts);
      if (this.lifecycle?.signal.aborted) throw new Error('Source page loading was cancelled.');
      if (!this.coreComponents && script.src.endsWith('/scripts/aem.js')) {
        window.hlx.codeBasePath = new URL('../', script.src).href.replace(/\/$/, '');
      }
    }
    this.dataset.status = 'rendered';
    this.measure();
    this.subscribeToSubmission();
  }

  subscribeToSubmission() {
    if (this.submissionStarted) return;
    this.submissionStarted = true;
    if (typeof this.bridge?.sendMessage !== 'function') {
      console.warn('[AEM Form Embed] SDK sendMessage is unavailable; submission messages are disabled.');
      return;
    }
    const notify = (success) => {
      if (this.lifecycle?.signal.aborted || this.submissionSucceeded || (!success && this.submissionFailed)) return;
      if (success) this.submissionSucceeded = true;
      else this.submissionFailed = true;
      Promise.resolve().then(() => {
        if (this.lifecycle?.signal.aborted) return undefined;
        return this.bridge.sendMessage(success
          ? 'The form has been submitted.' : 'The form could not be submitted.');
      }).then((response) => {
        if (response?.isError) throw new Error('The host rejected the submission message.');
      }).catch((error) => {
        if (!this.submissionMessageWarning) {
          this.submissionMessageWarning = true;
          console.warn('[AEM Form Embed] Unable to send submission message.', error);
        }
      });
    };
    const deadline = Date.now() + 30000;
    const observe = () => {
      if (this.lifecycle?.signal.aborted) return;
      const model = this.coreComponents ? window.guideBridge?.getFormModel?.() : window.myForm;
      if (typeof model?.subscribe === 'function') {
        this.submissionSubscriptions = [
          model.subscribe(() => notify(true), 'submitSuccess'),
          model.subscribe(() => notify(false), 'submitFailure'),
          model.subscribe(() => notify(false), 'submitError'),
        ];
      } else if (Date.now() >= deadline) {
        console.warn('[AEM Form Embed] Form model unavailable; submission messages are disabled.');
      } else {
        this.submissionTimer = setTimeout(observe, 250);
      }
    };
    observe();
  }

  disconnectedCallback() {
    this.lifecycle?.abort();
    if (this.navigationListener) this.navigation?.removeEventListener('navigate', this.navigationListener);
    clearTimeout(this.submissionTimer);
    this.submissionSubscriptions?.forEach((subscription) => subscription?.unsubscribe?.());
    this.sizeObserver?.disconnect();
    this.resources?.disconnect();
    this.headResources?.disconnect();
    this.pageHead?.forEach((node) => node.remove());
    this.restoreRequests?.();
    if (this.parentOverridden) {
      try {
        if (this.parentDescriptor) Object.defineProperty(window, 'parent', this.parentDescriptor);
        else window.parent = this.originalParent;
      } catch (error) {
        console.warn('[AEM Form Embed] Sandbox parent could not be restored.', error);
      }
      this.parentOverridden = false;
    }
    if (this.originalLocation) {
      window.Worker = this.originalWorker;
      window.hlx = this.originalHlx;
      try {
        history.replaceState(null, '', this.originalLocation);
      } catch (error) {
        console.warn('[AEM Form Embed] Sandbox history could not be restored.', error);
      }
    }
    this.bridge?.destroy?.();
  }
}

if (!customElements.get('aem-form-embed')) customElements.define('aem-form-embed', AEMFormEmbed);

// MCP runtime widgets use this established outer element, regardless of renderer.
export class AEMFormPage extends HTMLElement {
  connectedCallback() {
    if (this.started) return;
    this.started = true;
    this.pageLoad = this.load().catch((error) => {
      console.error('[AEM Form Embed] Widget page:', error);
      this.setAttribute('role', 'alert');
      this.textContent = `Unable to load native form widget: ${error.message}`;
    });
  }

  async load() {
    const invalidUrl = 'The form page must use an absolute HTTPS URL without credentials.';
    let url;
    try {
      url = new URL(this.getAttribute('url') || '');
    } catch {
      throw new Error(invalidUrl);
    }
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error(invalidUrl);
    const fragment = new URLSearchParams(url.hash.slice(1));
    const formId = fragment.get('form-id');
    const codeOrigin = this.getAttribute('code-origin') || fragment.get('code-origin');
    if (formId !== null || codeOrigin !== null) url.hash = '';
    const element = document.createElement('aem-form-embed');
    element.setAttribute('url', url.href);
    if (formId !== null) element.setAttribute('form-id', formId);
    if (codeOrigin !== null) element.setAttribute('code-origin', codeOrigin);
    this.replaceWith(element);
  }
}

if (!customElements.get('aem-embed')) customElements.define('aem-embed', AEMFormPage);
