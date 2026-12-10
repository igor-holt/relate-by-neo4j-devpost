const $ = (id) => document.getElementById(id);
const dependency = $('dependency');
let nodes = [], edges = [], paths = [], selected = 0;
let engineVersion = '';
const element = (tag, text, className) => {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (className) item.className = className;
  return item;
};

function selectPath(index) {
  selected = index;
  const row = paths[index];
  $('evidence').replaceChildren();
  const title = row ? row.name : 'No dependent paths';
  $('path-title').textContent = title;
  $('path-desc').textContent = row ? 'Each step links a dependency to the component that relies on it.' : 'This graph contains no dependent component for this selection.';
  if (row) {
    row.sources.forEach((source, i) => {
      const section = element('div', undefined, 'proof');
      section.append(element('span', 'STEP ' + (i + 1), 'proofnum'));
      section.append(element('h3', row.path[i + 1] + ' uses ' + row.path[i]));
      section.append(element('p', row.notes[i]));
      const link = element('a', 'View source ↗');
      const url = new URL(source);
      if (url.protocol === 'https:') {
        link.href = url.href;
        link.target = '_blank';
        link.rel = 'noreferrer';
        section.append(link);
      }
      $('evidence').append(section);
    });
  }
  document.querySelectorAll('.row').forEach((button, i) => button.setAttribute('aria-pressed', i === index));
  drawMap();
}

const svg = (tag, attrs = {}) => {
  const result = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attrs)) result.setAttribute(name, value);
  return result;
};

function drawMap() {
  const byName = new Map(nodes.map((node) => [node.name, node]));
  const root = nodes.find((node) => node.id === dependency.value);
  const layers = [[root.name]], edges = new Map();
  for (const row of paths) {
    row.path.forEach((name, i) => {
      layers[i] ||= [];
      if (!layers[i].includes(name)) layers[i].push(name);
      if (i) edges.set(JSON.stringify([row.path[i-1], name]), [row.path[i-1], name]);
    });
  }
  const highlight = paths[selected]?.path || [];
  const columnWidth = 188, nodeWidth = 166, nodeHeight = 50;
  const height = Math.max(210, 65 * Math.max(...layers.map((layer) => layer.length)) + 36);
  const width = layers.length * columnWidth + 12;
  const canvas = svg('svg', { viewBox: '0 0 ' + width + ' ' + height, width:'100%', role:'img','aria-label':'Impact flows from the selected model to route policies and workloads.' });
  canvas.style.minWidth = Math.min(width, 520) + 'px';
  const coords = new Map();
  layers.forEach((layer, i) => layer.forEach((name,j) => coords.set(name, {
    x: 12+i*columnWidth, y: ((j+1)/(layer.length+1))*height - nodeHeight/2
  })));
  for (const [from,to] of edges.values()) {
    const a = coords.get(from), b = coords.get(to);
    const startX = a.x + nodeWidth, endX = b.x, y1 = a.y+nodeHeight/2, y2 = b.y+nodeHeight/2, mid = (startX+endX)/2;
    const active = highlight.some((name,i) => name === from && highlight[i+1] === to);
    canvas.append(svg('path', {d:'M '+startX+' '+y1+' C '+mid+' '+y1+', '+mid+' '+y2+', '+endX+' '+y2,fill:'none',stroke:active?'#546e24':'#9aa790','stroke-width':active?2.5:1.5}));
  }
  for (const [name,{x,y}] of coords) {
    const node = byName.get(name);
    const focused = name === root.name;
    const rect = svg('rect',{x,y,width:nodeWidth,height:nodeHeight,rx:6,fill:focused?'#bddf78':highlight.includes(name)?'#edf5dd':'#ffffff',stroke:focused?'#789742':highlight.includes(name)?'#809e4a':'#bcc6b6'});
    const title = svg('title'); title.textContent = name; rect.append(title); canvas.append(rect);
    const kind = svg('text',{x:x+10,y:y+16,'font-size':8.5,'font-family':'ui-monospace,monospace','letter-spacing':'.6',fill:'#4e5c48'});
    kind.textContent = (node?.kind || 'component').toUpperCase();
    canvas.append(kind);
    const text = svg('text',{x:x+10,y:y+35,'font-size':name.length>22?10.5:12,'font-weight':'600',fill:'#25311e'});
    text.textContent=name;
    if (name.length>24) {text.setAttribute('textLength',nodeWidth-20); text.setAttribute('lengthAdjust','spacingAndGlyphs');}
    canvas.append(text);
  }
  $('map').replaceChildren(canvas);
  $('map-size').textContent = coords.size + ' components';
}

function render(result) {
  paths = result.rows;
  const directIds = new Set(paths.filter(row => row.hops===1).map(row => row.id));
  const transitiveIds = new Set(paths.filter(row => row.hops>1 && !directIds.has(row.id)).map(row => row.id));
  $('direct').textContent = directIds.size;
  $('transitive').textContent = transitiveIds.size;
  $('paths').replaceChildren();
  $('path-count').textContent = paths.length + (paths.length === 1 ? ' path' : ' paths');
  for (const [i,row] of paths.entries()) {
    const button = element('button',undefined,'row');
    button.type = 'button';
    button.append(element('span',String(i+1).padStart(2,'0'),'path-index'),element('span',row.path.join(' → '),'trail'),element('span',row.hops+' '+(row.hops===1?'hop':'hops'),'depth'));
    button.addEventListener('click', () => selectPath(i));
    $('paths').append(button);
  }
  if (!paths.length) $('paths').append(element('p','No dependent paths in this fixture.','empty'));
  $('outcomes').replaceChildren();
  for (const row of result.outcomes) {
    const card = element('div',undefined,'outcome');
    const tag = element('span',row.status,'outcome-status');
    tag.dataset.status = row.status;
    card.append(tag,element('h3',row.name),element('p',row.remaining.length?'Reachable: '+row.remaining.join(', '):'No reachable model'));
    const evidence = edges.find(edge => edge.from === row.id);
    if (evidence) {
      const link = element('a','Routing rule ↗');
      link.href=evidence.source;
      link.target='_blank';
      link.rel='noreferrer';
      link.title=evidence.note;
      card.append(link);
    }
    $('outcomes').append(card);
  }
  $('query-list').replaceChildren();
  for (const query of result.executed) {
    $('query-list').append(element('pre',query.statement),element('p','Parameters '+ JSON.stringify(query.params),'query-params'));
  }
  const deep = paths.findIndex(row => row.hops > 1);
  selectPath(deep >= 0 ? deep : 0);
  $('status').textContent = 'Relate ' + engineVersion + ' · in browser';
  $('status').className='engine ready';
}
function showError(message) {
  $('error').textContent='The graph could not run. '+message;
  $('error').hidden=false;
  $('status').textContent='Engine unavailable';
  dependency.disabled = true;
}

const worker = new Worker('./engine.js',{type:'module'});
worker.onerror = () => showError('Try reloading this page in a current browser.');
worker.onmessage = ({data}) => {
  if (data.action==='error') {showError(data.message); return;}
  if (data.action==='ready') {
    nodes=data.nodes;
    edges=data.edges;
    engineVersion=data.version;
    const models = nodes.filter(node => ['gemini-nano','gemini-flash-lite'].includes(node.id));
    dependency.replaceChildren(...models.map(node=>new Option(node.name,node.id)));
    const requested=new URL(location.href).searchParams.get('model');
    dependency.value=models.some(node=>node.id===requested)?requested:'gemini-nano';
    dependency.disabled=false;
    run();
  } else if (data.action==='result' && data.id===dependency.value) render(data);
};
function run() {
  $('status').textContent='Running Cypher…';
  worker.postMessage({action:'query',id:dependency.value});
}
dependency.addEventListener('change', () => {
  const url = new URL(location.href); url.searchParams.set('model',dependency.value);
  history.replaceState(null,'',url);
  run();
});
worker.postMessage({action:'init'});
