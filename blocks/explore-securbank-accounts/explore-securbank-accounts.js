const PREVIEW_RESULT = {
  arguments: {
    account_goal: 'saving',
  },
  records: [
    {
      id: 'explore-bank-accounts-1',
      name: 'Investment Account',
      description: 'Invest today, secure tomorrow.',
      features: [
        'Diversification: Spread risk across various assets.',
        'Compounded Growth: Maximize returns over time.',
        'Tax Benefits: Enjoy potential tax savings.',
        'Liquidity: Easy access to funds when needed.',
        'Professional Management: Expert portfolio guidance.',
        'Retirement Planning: Secure your financial future.',
      ],
      price: null,
      image_url: 'https://www.securbankdemo.com/media_10fae3dfa73b58b0b073189e6d27643a6a3cb309c.jpg?width=750&format=jpg&optimize=medium',
      source_url: 'https://www.securbankdemo.com/accounts',
    },
    {
      id: 'explore-bank-accounts-2',
      name: 'Customized Bank Account',
      description: 'Save Your Money and Time',
      features: [],
      price: null,
      image_url: 'https://www.securbankdemo.com/media_1f6cdaf8a153b05392da33224af495c6841186e70.jpg?width=750&format=jpg&optimize=medium',
      source_url: 'https://www.securbankdemo.com/accounts',
    },
    {
      id: 'explore-bank-accounts-3',
      name: 'Build a Strong Foundation',
      description: "Our high-yield accounts offer great returns and special bonuses, ensuring your family's financial stability and growth.",
      features: [],
      price: null,
      image_url: 'https://www.securbankdemo.com/media_19ff4d30e8cb30c1fbde806798196dabe4f7cb614.jpg?width=750&format=jpg&optimize=medium',
      source_url: 'https://www.securbankdemo.com/accounts',
    },
  ],
};

const BLOCK = 'explore-securbank-accounts';
const JOURNEY_LABEL = 'Request account follow-up';
let instance = 0;

function el(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined && content !== null) node.textContent = content;
  return node;
}

function icon(className) {
  const node = el('span', className);
  node.setAttribute('aria-hidden', 'true');
  return node;
}

function text(value) {
  if (value === undefined || value === null) return '';
  return String(value).trim();
}

function safeUrl(value, schemes) {
  const raw = text(value);
  if (!raw) return '';
  try {
    const url = new URL(raw);
    return schemes.includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function plural(count, one, many) {
  return `${count} ${count === 1 ? one : many}`;
}

function renderCard(record, bridge) {
  const card = el('li', 'account-card');
  const name = text(record.name);
  const features = Array.isArray(record.features)
    ? record.features.map(text).filter(Boolean)
    : [];

  const media = el('figure', 'account-media');
  const image = safeUrl(record.image_url, ['https:']);
  if (image) {
    const img = el('img');
    img.src = image;
    img.alt = name;
    img.width = 750;
    img.height = 562;
    img.loading = 'eager';
    media.append(img);
  }
  if (features.length) {
    media.append(el('span', 'benefit-badge', plural(features.length, 'published benefit', 'published benefits')));
  }
  card.append(media);

  if (name) card.append(el('h2', 'account-name', name));
  const description = text(record.description);
  if (description) card.append(el('p', 'account-desc', description));

  if (features.length) {
    const details = el('details', 'account-benefits');
    const summary = el('summary', 'benefits-toggle');
    const label = el('span');
    label.append(el('span', 'toggle-closed', 'Show benefits'), el('span', 'toggle-open', 'Hide benefits'));
    summary.append(label, icon('toggle-icon'));
    const list = el('ul', 'benefit-list');
    list.tabIndex = 0;
    list.setAttribute('aria-label', name ? `${name} benefits` : 'Benefits');
    features.forEach((feature) => {
      const item = el('li', 'benefit-item');
      item.append(icon('benefit-check'), el('span', '', feature));
      list.append(item);
    });
    details.append(summary, list);
    card.append(details);
  }

  const href = safeUrl(record.source_url, ['https:', 'tel:']);
  if (href) {
    const link = el('a', 'account-link', 'View on SecurBank');
    link.href = href;
    if (href.startsWith('https:')) {
      link.target = '_blank';
      link.rel = 'noopener';
      link.addEventListener('click', (event) => {
        if (!bridge?.isConnected) return;
        event.preventDefault();
        bridge.openLink(href).catch(() => {});
      });
    }
    link.append(icon('link-icon'));
    card.append(link);
  }
  return card;
}

function render(block, result, bridge) {
  const args = result && typeof result.arguments === 'object' && result.arguments
    ? result.arguments
    : {};
  const records = Array.isArray(result?.records)
    ? result.records.filter((r) => r && typeof r === 'object')
    : [];
  const goal = text(args.account_goal);

  instance += 1;
  const titleId = `${BLOCK}-title-${instance}`;
  block.setAttribute('role', 'region');
  block.setAttribute('aria-labelledby', titleId);

  const head = el('header', 'accounts-head');
  const title = el('h1', 'accounts-title', 'SecurBank accounts');
  title.id = titleId;
  const meta = el('p', 'accounts-meta');
  if (records.length) {
    meta.append(plural(records.length, 'published account', 'published accounts'));
    if (goal) meta.append(' · Your goal: ', el('span', 'goal-value', goal));
  } else {
    meta.textContent = 'No published accounts matched';
  }
  head.append(title, meta);

  const nodes = [head];
  if (records.length) {
    const track = el('ul', 'account-track');
    track.tabIndex = 0;
    track.setAttribute('aria-label', 'SecurBank accounts, scroll sideways for more');
    records.forEach((record) => track.append(renderCard(record, bridge)));
    nodes.push(track);
  }

  const actions = el('footer', 'accounts-actions');
  const button = el('button', 'button-primary', JOURNEY_LABEL);
  button.type = 'button';
  button.dataset.journey = 'request-securbank-account-follow-up';
  const status = el('p', 'accounts-status');
  status.setAttribute('role', 'status');
  status.hidden = true;
  button.addEventListener('click', async () => {
    if (!bridge?.isConnected) return;
    const prompt = goal
      ? `${JOURNEY_LABEL} from SecurBank about ${goal}`
      : `${JOURNEY_LABEL} from SecurBank`;
    button.disabled = true;
    status.hidden = true;
    try {
      const sent = await bridge.sendMessage(prompt);
      if (sent?.isError === true) throw new Error('delivery failed');
    } catch {
      status.textContent = 'Couldn’t send the request. Try again.';
      status.hidden = false;
    } finally {
      button.disabled = false;
    }
  });
  actions.append(button, status);
  nodes.push(actions);

  block.replaceChildren(...nodes);
}

export default async function decorate(block, bridge) {
  const live = bridge?.isConnected && bridge.hostContext?.preview !== true;
  let result = PREVIEW_RESULT;
  if (live) {
    try {
      result = (await bridge.toolResult)?.structuredContent ?? { records: [] };
    } catch {
      result = { records: [] };
    }
  }
  render(block, result, bridge);

  if (bridge?.isConnected) {
    const applyTheme = (context) => {
      const theme = context?.theme;
      if (theme === 'light' || theme === 'dark') block.dataset.theme = theme;
    };
    applyTheme(bridge.hostContext);
    bridge.onContextChange(applyTheme);
    bridge.autoResize(block);
  }
}
