const PREVIEW_RESULT = {
  arguments: {
    card_id: 'apex-card',
  },
  records: [
    {
      id: 'credit-cards-1',
      name: 'Apex Credit Card',
      description: 'Earn premium rewards tailored for the driven professional on the move.',
      features: [
        '$97 annual fee if you spend less than $40,000 a year on eligible purchases',
        '21.99% p.a. interest rate on purchases',
        '$8,000 minimum credit limit and you expect you will be able to repay all or most of the closing balance each month',
        'No ongoing annual fee if you spend $40,000 a year or more on eligible purchases (less refunds or reversals.)',
      ],
      price: null,
      image_url: 'https://www.securbankdemo.com/media_17286a01f0231f613f4df00f087253507b8a8c919.png?width=750&format=png&optimize=medium',
      source_url: 'https://www.securbankdemo.com/creditcards/apex-card?category=business',
      card_id: 'apex-card',
      category: 'business',
      offer: null,
      annual_fee: '$97 annual fee if you spend less than $40,000 a year on eligible purchases; no ongoing annual fee if you spend $40,000 a year or more on eligible purchases',
      interest_rate: '21.99% p.a. on purchases',
      minimum_credit_limit: '$8,000',
      benefits: [
        'Save on annual fees: Reduce ongoing card costs with our lowest annual card fee',
        'Complimentary purchase protection insurance: or loss or theft of, or accidental damage to new personal items purchased with your card anywhere in the world, for 90 days from when you get your item',
        'Fraud protection: We proactively detects fraudulent transactions, so you can enjoy 100% peace of mind with all purchases.',
        'Digital wallet payments: Tap and pay with the smartphones and wearables you already own and use everyday.',
      ],
      considerations: [
        'No SecurBank Reward or Frequent Flyer Points benefits',
        'A higher interest rate on purchases compared to the SecurBank Low Rate card',
        'A higher Annual Fee compared to the SecurBank First card',
      ],
    },
  ],
  compare_options: [
    {
      id: 'credit-cards-2',
      name: 'Travel Vlogger Credit Card',
      card_id: 'frequent-flyer-credit-card',
    },
    {
      id: 'credit-cards-3',
      name: 'Rewards Card',
      card_id: 'rewards-card',
    },
    {
      id: 'credit-cards-4',
      name: 'Low Rate Card',
      card_id: 'low-rate-card',
    },
    {
      id: 'credit-cards-5',
      name: 'Low Fee Card',
      card_id: 'low-fee-card',
    },
    {
      id: 'credit-cards-6',
      name: 'The Ultimate Card',
      card_id: 'the-ultimate-card',
    },
  ],
};

const EMPTY_TEXT = "That card isn't available. Ask to see the SecurBank card list.";
const ERROR_TEXT = "Couldn't load this card's details. Try asking again.";
const SEND_ERROR_TEXT = "Couldn't send that request. Try again.";
const SVG_NS = 'http://www.w3.org/2000/svg';

let instanceCount = 0;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function hasText(value) {
  return typeof value === 'string' ? value.trim() !== '' : value !== undefined && value !== null && value !== '';
}

function textList(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => hasText(item));
}

function safeHref(value) {
  if (!hasText(value)) return null;
  try {
    const url = new URL(String(value));
    return url.protocol === 'https:' || url.protocol === 'tel:' ? url.href : null;
  } catch (e) {
    return null;
  }
}

function connected(bridge) {
  return Boolean(bridge && bridge.isConnected);
}

async function send(bridge, text, status) {
  if (!connected(bridge)) return;
  const statusLine = status;
  statusLine.hidden = true;
  statusLine.textContent = '';
  try {
    const result = await bridge.sendMessage(text);
    if (result && result.isError === true) throw new Error('delivery failed');
  } catch (e) {
    statusLine.textContent = SEND_ERROR_TEXT;
    statusLine.hidden = false;
  }
}

function chevron() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'more-chevron');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M4 6l4 4 4-4');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.5');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.append(path);
  return svg;
}

function buildHead(record, nameId, bridge) {
  const head = el('header', 'card-head');
  const imageHref = safeHref(record.image_url);
  if (imageHref && imageHref.startsWith('https:')) {
    const img = el('img', 'card-image');
    img.src = imageHref;
    img.alt = hasText(record.name) ? String(record.name) : '';
    img.width = 160;
    img.height = 90;
    img.addEventListener('error', () => {
      img.remove();
      head.classList.add('card-head-noimage');
    });
    head.append(img);
  } else {
    head.classList.add('card-head-noimage');
  }

  const ident = el('div', 'card-ident');
  const titleRow = el('div', 'card-title-row');
  if (hasText(record.name)) {
    const name = el('h2', 'card-name', record.name);
    name.id = nameId;
    titleRow.append(name);
  }
  if (hasText(record.category)) titleRow.append(el('span', 'badge', record.category));
  if (titleRow.childElementCount) ident.append(titleRow);
  if (hasText(record.description)) ident.append(el('p', 'card-description', record.description));

  const sourceHref = safeHref(record.source_url);
  if (sourceHref) {
    const link = el('a', 'source-link', 'View card page');
    link.href = sourceHref;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    if (sourceHref.startsWith('https:')) {
      link.addEventListener('click', (event) => {
        if (!connected(bridge)) return;
        event.preventDefault();
        bridge.openLink(sourceHref);
      });
    }
    ident.append(link);
  }
  head.append(ident);
  return head;
}

function buildOffer(record) {
  if (!hasText(record.offer)) return null;
  const offer = el('div', 'offer');
  offer.append(el('span', 'badge-highlight', 'New-card offer'));
  offer.append(el('p', 'offer-text', record.offer));
  return offer;
}

function buildTerms(record) {
  const rows = [
    ['Annual fee', record.annual_fee],
    ['Interest rate', record.interest_rate],
    ['Minimum credit limit', record.minimum_credit_limit],
  ].filter(([, value]) => hasText(value));
  if (!rows.length) return null;
  const terms = el('dl', 'terms');
  terms.setAttribute('aria-label', 'Key terms');
  rows.forEach(([label, value]) => {
    const row = el('div', 'terms-row');
    row.append(el('dt', 'terms-label', label));
    const dd = el('dd', 'terms-value', value);
    if (String(value).length > 60) dd.classList.add('terms-value-long');
    row.append(dd);
    terms.append(row);
  });
  return terms;
}

function buildMore(record, groupName) {
  const groups = [
    ['Benefits', textList(record.benefits)],
    ['Considerations', textList(record.considerations)],
  ].filter(([, items]) => items.length);
  if (!groups.length) return null;
  const more = el('div', 'more');
  groups.forEach(([label, items]) => {
    const details = el('details', 'more-item');
    details.setAttribute('name', groupName);
    const summary = el('summary', 'more-summary', label);
    summary.append(' ');
    summary.append(el('span', 'more-count', items.length));
    summary.append(chevron());
    details.append(summary);
    const panel = el('div', 'more-panel');
    panel.tabIndex = 0;
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', label);
    const list = el('ul', 'more-list');
    items.forEach((item) => list.append(el('li', '', item)));
    panel.append(list);
    details.append(panel);
    more.append(details);
  });
  return more;
}

function buildActions(record, compareOptions, uid, bridge, status) {
  const actions = el('footer', 'actions');
  const options = (Array.isArray(compareOptions) ? compareOptions : [])
    .filter((option) => option && hasText(option.name) && hasText(option.card_id));

  if (options.length && hasText(record.card_id)) {
    const compare = el('div', 'compare');
    const selectId = `${uid}-compare-select`;
    const label = el('label', 'compare-label', 'Compare with');
    label.htmlFor = selectId;
    const select = el('select', 'compare-select');
    select.id = selectId;
    const placeholder = el('option', '', 'Compare with…');
    placeholder.value = '';
    placeholder.selected = true;
    select.append(placeholder);
    options.forEach((option) => {
      const opt = el('option', '', option.name);
      opt.value = String(option.card_id);
      select.append(opt);
    });
    const button = el('button', 'button-secondary', 'Compare');
    button.type = 'button';
    button.disabled = true;
    select.addEventListener('change', () => {
      button.disabled = select.value === '';
    });
    button.addEventListener('click', () => {
      const chosen = options.find((option) => String(option.card_id) === select.value);
      if (!chosen) return;
      const viewedName = hasText(record.name) ? record.name : record.card_id;
      send(bridge, `Compare ${viewedName} and ${chosen.name} (${record.card_id}, ${chosen.card_id})`, status);
    });
    compare.append(label, select, button);
    actions.append(compare);
  }

  if (hasText(record.name)) {
    const apply = el('button', 'button-primary', `Apply for ${record.name}`);
    apply.type = 'button';
    apply.addEventListener('click', () => {
      const id = hasText(record.card_id) ? ` (${record.card_id})` : '';
      send(bridge, `Apply for the ${record.name}${id}`, status);
    });
    actions.append(apply);
  }
  return actions.childElementCount ? actions : null;
}

function buildCard(record, compareOptions, bridge) {
  instanceCount += 1;
  const uid = `vsc-${instanceCount}`;
  const nameId = `${uid}-card-name`;
  const article = el('article', 'card-detail');
  if (hasText(record.name)) article.setAttribute('aria-labelledby', nameId);
  const status = el('p', 'status');
  status.setAttribute('role', 'status');
  status.hidden = true;
  [
    buildHead(record, nameId, bridge),
    buildOffer(record),
    buildTerms(record),
    buildMore(record, `${uid}-more`),
    buildActions(record, compareOptions, uid, bridge, status),
  ].forEach((part) => {
    if (part) article.append(part);
  });
  article.append(status);
  return article;
}

function buildMessage(text) {
  const article = el('article', 'card-detail');
  const head = el('header', 'card-head card-head-noimage');
  const ident = el('div', 'card-ident');
  ident.append(el('h2', 'card-name', 'SecurBank credit card'));
  ident.append(el('p', 'card-description', text));
  head.append(ident);
  article.append(head);
  return article;
}

function buildSkeleton() {
  const article = el('article', 'card-detail card-skeleton');
  article.setAttribute('aria-busy', 'true');
  const head = el('div', 'card-head');
  head.append(el('div', 'skeleton skeleton-image'));
  const ident = el('div', 'card-ident');
  ident.append(el('div', 'skeleton skeleton-line'), el('div', 'skeleton skeleton-line skeleton-short'));
  head.append(ident);
  article.append(head);
  const terms = el('div', 'terms');
  for (let i = 0; i < 3; i += 1) {
    const row = el('div', 'terms-row');
    row.append(el('div', 'skeleton skeleton-line'), el('div', 'skeleton skeleton-line'));
    terms.append(row);
  }
  article.append(terms);
  return article;
}

function render(block, result, bridge) {
  const records = Array.isArray(result && result.records)
    ? result.records.filter((record) => record && typeof record === 'object')
    : [];
  const compareOptions = result && result.compare_options;
  if (!records.length) {
    block.replaceChildren(buildMessage(EMPTY_TEXT));
    return;
  }
  if (records.length === 1) {
    block.replaceChildren(buildCard(records[0], compareOptions, bridge));
    return;
  }
  const track = el('div', 'card-track');
  track.setAttribute('role', 'list');
  records.forEach((record) => {
    const card = buildCard(record, compareOptions, bridge);
    card.setAttribute('role', 'listitem');
    track.append(card);
  });
  block.replaceChildren(track);
}

function applyTheme(block, theme) {
  if (theme === 'dark' || theme === 'light') block.dataset.theme = theme;
}

export default async function decorate(block, bridge) {
  const live = connected(bridge) && bridge.hostContext?.preview !== true;

  if (connected(bridge)) {
    applyTheme(block, bridge.hostContext?.theme);
    bridge.onContextChange((context) => {
      applyTheme(block, context?.theme ?? bridge.hostContext?.theme);
    });
  }

  if (!live) {
    render(block, PREVIEW_RESULT, bridge);
    if (connected(bridge)) bridge.autoResize(block);
    return;
  }

  block.replaceChildren(buildSkeleton());
  bridge.autoResize(block);
  try {
    const toolResult = await bridge.toolResult;
    if (toolResult?.isError === true || !toolResult?.structuredContent) {
      block.replaceChildren(buildMessage(ERROR_TEXT));
    } else {
      render(block, toolResult.structuredContent, bridge);
    }
  } catch (e) {
    block.replaceChildren(buildMessage(ERROR_TEXT));
  }
}
