const PREVIEW_RESULT = {
  arguments: {
    card_ids: 'apex-card,frequent-flyer-credit-card',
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
    {
      id: 'credit-cards-2',
      name: 'Travel Vlogger Credit Card',
      description: 'Offering rewards on travel spends, airline miles, and exclusive travel perks for content creators on the go.',
      features: [
        '$97 annual fee if you spend less than $40,000 a year on eligible purchases',
        '21.99% p.a. interest rate on purchases',
        '$8,000 minimum credit limit and you expect you will be able to repay all or most of the closing balance each month',
        'No ongoing annual fee if you spend $40,000 a year or more on eligible purchases (less refunds or reversals.)',
      ],
      price: null,
      image_url: 'https://www.securbankdemo.com/media_1edeaab7228e02bb1dbf2934d2b9355a924884853.png?width=750&format=png&optimize=medium',
      source_url: 'https://www.securbankdemo.com/creditcards/frequent-flyer-credit-card?category=travel',
      card_id: 'frequent-flyer-credit-card',
      category: 'travel',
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
};

const JOURNEY = 'view-securbank-credit-card';
let instanceCount = 0;

const TERM_FIELDS = [
  { key: 'annual_fee', label: 'Annual fee', strong: false },
  { key: 'interest_rate', label: 'Interest rate', strong: true },
  { key: 'minimum_credit_limit', label: 'Minimum credit limit', strong: true },
];

const LIST_PANELS = [
  { key: 'benefits', label: 'Benefits' },
  { key: 'considerations', label: 'Considerations' },
  { key: 'features', label: 'Features' },
];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

function isEmpty(value) {
  if (value === null || value === undefined) return true;
  if (Array.isArray(value)) return value.filter((v) => !isEmpty(v)).length === 0;
  return String(value).trim() === '';
}

function listItems(value) {
  if (Array.isArray(value)) return value.filter((v) => !isEmpty(v)).map(String);
  return isEmpty(value) ? [] : [String(value)];
}

function sameValue(a, b) {
  if (isEmpty(a) && isEmpty(b)) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    const left = listItems(a);
    const right = listItems(b);
    return left.length === right.length && left.every((v, i) => v === right[i]);
  }
  return !isEmpty(a) && !isEmpty(b) && String(a) === String(b);
}

function safeUrl(value) {
  if (isEmpty(value)) return null;
  try {
    const url = new URL(String(value));
    return url.protocol === 'https:' ? url.href : null;
  } catch (e) {
    return null;
  }
}

function valueNode(field, value) {
  const dd = el('dd', 'term-value');
  if (isEmpty(value)) {
    dd.classList.add('term-value-missing');
    dd.textContent = 'Not published';
  } else if (field.strong) {
    dd.append(el('strong', '', value));
  } else {
    dd.textContent = String(value);
  }
  return dd;
}

function buildList(items) {
  const ul = el('ul', 'term-list');
  items.forEach((item) => ul.append(el('li', '', item)));
  return ul;
}

function sharedHead() {
  const head = el('div', 'shared-head');
  head.append(el('span', 'badge', 'Same on both cards'));
  return head;
}

function buildTermsPanel(cards) {
  const fields = TERM_FIELDS.filter((f) => cards.some((c) => !isEmpty(c[f.key])));
  if (!fields.length) return null;
  const differing = fields.filter((f) => !sameValue(cards[0][f.key], cards[1][f.key]));
  const shared = fields.filter((f) => !differing.includes(f));
  const panel = document.createDocumentFragment();

  if (differing.length) {
    const dl = el('dl', 'term-rows term-rows-split');
    differing.forEach((field) => {
      const row = el('div', 'term-row');
      row.append(el('dt', 'term-label', field.label));
      const pair = el('div', 'term-pair');
      cards.forEach((card) => {
        const cell = el('div', 'term-cell');
        cell.append(el('span', 'term-card-name', card.name));
        const value = valueNode(field, card[field.key]);
        const inner = el('span', value.className);
        while (value.firstChild) inner.append(value.firstChild);
        cell.append(inner);
        pair.append(cell);
      });
      const dd = el('dd', 'term-value');
      dd.append(pair);
      row.append(dd);
      dl.append(row);
    });
    panel.append(dl);
  }

  if (shared.length) {
    panel.append(sharedHead());
    const dl = el('dl', 'term-rows');
    shared.forEach((field) => {
      const row = el('div', 'term-row');
      row.append(el('dt', 'term-label', field.label), valueNode(field, cards[0][field.key]));
      dl.append(row);
    });
    panel.append(dl);
  }
  return panel;
}

function buildListPanel(cards, key) {
  if (cards.every((c) => isEmpty(c[key]))) return null;
  const panel = document.createDocumentFragment();
  if (sameValue(cards[0][key], cards[1][key])) {
    panel.append(sharedHead(), buildList(listItems(cards[0][key])));
    return panel;
  }
  const split = el('div', 'term-split');
  cards.forEach((card) => {
    const cell = el('div', 'term-cell');
    cell.append(el('span', 'term-card-name', card.name));
    const items = listItems(card[key]);
    if (items.length) cell.append(buildList(items));
    else cell.append(el('p', 'term-value term-value-missing', 'Not published'));
    split.append(cell);
  });
  panel.append(split);
  return panel;
}

function buildCardHead(card, bridge, status) {
  const li = el('li', 'card-head');
  const src = safeUrl(card.image_url);
  if (src) {
    const figure = el('figure', 'card-image');
    const img = el('img');
    img.src = src;
    img.alt = isEmpty(card.name) ? '' : String(card.name);
    img.width = 750;
    img.height = 469;
    img.loading = 'eager';
    img.addEventListener('error', () => figure.classList.add('card-image-failed'));
    figure.append(img);
    li.append(figure);
  } else {
    li.append(el('div', 'card-image-slot'));
  }
  li.append(el('h2', 'card-name', isEmpty(card.name) ? '' : card.name));
  const badgeSlot = el('div', 'card-badge-slot');
  if (!isEmpty(card.category)) badgeSlot.append(el('span', 'badge badge-category', card.category));
  li.append(badgeSlot);
  li.append(el('p', 'card-tagline', isEmpty(card.description) ? '' : card.description));

  if (!isEmpty(card.card_id)) {
    const button = el('button', 'button-primary card-action', 'View details');
    button.type = 'button';
    button.dataset.action = JOURNEY;
    button.dataset.cardId = String(card.card_id);
    button.setAttribute('aria-label', `View details of ${isEmpty(card.name) ? card.card_id : card.name}`);
    button.addEventListener('click', async () => {
      if (!bridge?.isConnected) return;
      const label = isEmpty(card.name) ? 'card' : card.name;
      const prompt = `Show the SecurBank ${label} (${card.card_id})`;
      status.textContent = '';
      try {
        const result = await bridge.sendMessage(prompt);
        if (result?.isError === true) status.textContent = 'The request could not be sent. Try again.';
      } catch (e) {
        status.textContent = 'The request could not be sent. Try again.';
      }
    });
    li.append(button);
  }
  return li;
}

function render(block, result, bridge) {
  instanceCount += 1;
  const uid = `${block.className.split(' ')[0] || 'compare'}-${instanceCount}`;
  const records = Array.isArray(result?.records)
    ? result.records.filter((r) => r && typeof r === 'object')
    : [];
  const root = el('div', 'card-compare');
  const title = el('h1', 'visually-hidden');
  title.id = `${uid}-title`;
  root.setAttribute('role', 'region');
  root.setAttribute('aria-labelledby', title.id);
  root.append(title);

  if (records.length < 2) {
    title.textContent = 'Credit card comparison';
    root.append(el('p', 'compare-empty', 'Choose two SecurBank credit cards to compare.'));
    block.replaceChildren(root);
    return;
  }

  const cards = records.slice(0, 2);
  title.textContent = `Credit card comparison: ${cards.map((c) => c.name).filter((n) => !isEmpty(n)).join(' and ')}`;
  const status = el('p', 'visually-hidden');
  status.setAttribute('role', 'status');

  const grid = el('div', 'compare-grid');
  const heads = el('ul', 'card-heads');
  heads.setAttribute('aria-label', 'Cards compared');
  cards.forEach((card) => heads.append(buildCardHead(card, bridge, status)));
  grid.append(heads);
  root.append(grid);

  const panels = [{ key: 'terms', label: 'Terms', content: buildTermsPanel(cards) }]
    .concat(LIST_PANELS.map((p) => ({ ...p, content: buildListPanel(cards, p.key) })))
    .filter((p) => p.content);

  if (panels.length) {
    const terms = el('section', 'terms');
    terms.setAttribute('aria-label', 'Published terms');
    const tabs = el('div', 'term-tabs');
    tabs.setAttribute('role', 'radiogroup');
    tabs.setAttribute('aria-label', 'Show published');
    terms.append(tabs);
    const panelNodes = [];
    panels.forEach((p, i) => {
      const label = el('label', 'term-tab');
      const input = el('input');
      input.type = 'radio';
      input.name = `${uid}-term-view`;
      input.value = p.key;
      input.checked = i === 0;
      label.append(input, document.createTextNode(p.label));
      tabs.append(label);
      const panel = el('div', `term-panel term-panel-${p.key}`);
      panel.tabIndex = 0;
      panel.setAttribute('aria-label', p.label);
      panel.hidden = i !== 0;
      panel.append(p.content);
      panelNodes.push(panel);
      terms.append(panel);
      input.addEventListener('change', () => {
        if (!input.checked) return;
        panelNodes.forEach((node, j) => { node.hidden = j !== i; });
        tabs.querySelectorAll('.term-tab').forEach((t, j) => t.classList.toggle('is-selected', j === i));
      });
      if (i === 0) label.classList.add('is-selected');
    });
    root.append(terms);
  }
  root.append(status);
  block.replaceChildren(root);
}

function applyTheme(block, bridge) {
  const theme = bridge?.hostContext?.theme;
  if (theme === 'dark' || theme === 'light') block.dataset.theme = theme;
}

export default async function decorate(block, bridge) {
  let result = PREVIEW_RESULT;
  const live = bridge?.isConnected === true && bridge?.hostContext?.preview !== true;
  if (bridge?.isConnected) {
    applyTheme(block, bridge);
    bridge.onContextChange?.(() => applyTheme(block, bridge));
  }
  if (live) {
    const toolResult = await bridge.toolResult;
    result = toolResult?.structuredContent ?? { records: [] };
  }
  render(block, result, bridge);
  if (bridge?.isConnected) bridge.autoResize(block);
}
