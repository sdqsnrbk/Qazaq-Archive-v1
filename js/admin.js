'use strict';

// Keep field order identical to the Python indexer.
const indexKeys = ['id','category_id','full_name','headline','date','location'];
const media = {
  videos: ['title','url','source_type','date','note'],
  photos: ['url','source_url','caption','date'],
  articles: ['title','publisher','url','date']
};
const categoryKeys = ['id','title','year','description'];
const recordKeys = [...indexKeys,'summary'];
const labelFor = key => key[0].toUpperCase()+key.slice(1).replaceAll('_',' ');
const compare = (a,b) => a < b ? -1 : a > b ? 1 : 0;

function action(title,handler,cls) {
  return Object.assign(el('button',title,cls),{type:'button',onclick:handler});
}
function download(name,data) {
  const blob = new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'});
  const a = link('',URL.createObjectURL(blob));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href),30000);
}

// Each editor owns its controls so repeated field names never collide.
function fields(container,keys,data={},nested=false) {
  const controls = {};
  for (const key of keys) {
    const select = ['category_id','source_type'].includes(key);
    const label = el('label',key === 'category_id' ? 'Category' : labelFor(key));
    const input = el(select ? 'select' : ['summary','description','note'].includes(key) ? 'textarea' : 'input');
    controls[key] = input;
    input.name = key;
    input.required = !(key === 'note' || (nested && key === 'date'));
    if (key === 'source_type') input.append(new Option('YouTube / external link','embed'),new Option('Direct video file','self_hosted'));
    if (key === 'id') {
      input.pattern = '[a-z0-9-]+';
      input.title = 'Use lowercase letters a–z, digits and hyphens only.';
      input.placeholder = 'lowercase-slug';
    }
    if (key === 'date') input.type = 'date';
    if (key.endsWith('url')) {
      input.type = 'url';
      input.placeholder = 'https://';
    }
    if (data[key] != null) input.value = data[key];
    input.oninput = () => input.setCustomValidity('');
    label.append(input);
    container.append(label);
  }
  return controls;
}

function values(controls) {
  const obj = {};
  for (const [key,input] of Object.entries(controls)) {
    const value = input.value.trim();
    input.setCustomValidity(key.endsWith('url') && !web(value) ? 'Enter an absolute HTTP or HTTPS URL.' :
      input.required && !value ? 'Enter a value.' : '');
    obj[key] = value;
  }
  return obj;
}

function collection(parent,kind,keys,items,onChange=()=>{}) {
  const group = el('div');
  const rows = new Set();
  function add(data={}) {
    const box = el('fieldset');
    const controls = fields(box,keys,data,true);
    rows.add(controls);
    box.oninput = onChange;
    box.append(action('Remove',() => {
      rows.delete(controls);
      box.remove();
      onChange();
    }));
    group.append(box);
  }
  items.forEach(add);
  parent.append(group,action('+ Add '+(kind === 'categories' ? 'category' : kind.slice(0,-1)),() => {
    add();
    onChange();
  }));
  return () => Array.from(rows,values);
}

async function builder() {
  const [categories,index] = await Promise.all(['categories','index'].map(readJSON));
  const details = el('details');
  const editor = el('form');
  details.append(el('summary','Edit categories'),editor);
  const area = el('section');
  const file = Object.assign(el('input'),{type:'file',accept:'.json,application/json'});
  const label = el('label','Import a record JSON file');
  label.append(file);
  main.className = 'narrow';
  main.replaceChildren(el('h1','Archive builder'),
    el('p','Edits stay in this browser until you download them. Place record files in data/records/ and categories.json in data/. Push changes to main on GitHub to rebuild the index. For local updates, save index.json in data/ too.'),
    details,label,action('New record',() => { file.value=''; edit(); }),area);

  let select;
  function refresh(selected=select?.value) {
    const list = getCategories();
    select.replaceChildren(...list.filter(c => slug(c.id)).map(c => new Option(c.title || c.id,c.id)));
    if (selected) select.value = selected;
  }
  const getCategories = collection(editor,'categories',categoryKeys,categories,() => refresh());
  function checkedCategories() {
    const list = getCategories();
    const ids = new Set(list.map(c => c.id));
    details.open = true;
    if (!editor.reportValidity()) return null;
    if (!list.length || ids.size !== list.length) {
      alert('Provide at least one category and use unique IDs.');
      return null;
    }
    const orphan = index.find(row => !ids.has(row.category_id));
    if (orphan) {
      alert('Category still used by '+orphan.id+'. Move its records first.');
      return null;
    }
    return list;
  }
  editor.append(action('Download categories.json',() => {
    const list = checkedCategories();
    if (list) download('categories.json',list);
  },'primary'));

  function edit(data={}) {
    const form = el('form');
    form.onsubmit = event => event.preventDefault();
    area.replaceChildren(form);
    const controls = fields(form,recordKeys,data);
    select = controls.category_id;
    refresh(data.category_id);
    const groups = {};
    for (const [kind,keys] of Object.entries(media)) {
      form.append(el('h2',labelFor(kind)));
      groups[kind] = collection(form,kind,keys,data[kind] || []);
    }
    function save(manual) {
      const expanded = details.open;
      if (!checkedCategories()) return;
      details.open = expanded;
      const record = values(controls);
      for (const kind of Object.keys(groups)) record[kind] = groups[kind]();
      if (!form.reportValidity()) return;
      if (!manual) return download(record.id+'.json',record);
      // Retain earlier manual updates until the page is reloaded.
      const row = Object.fromEntries(indexKeys.map(key => [key,record[key]]));
      const position = index.findIndex(item => item.id === row.id);
      if (position < 0) index.push(row);
      else index[position] = row;
      index.sort((a,b) => compare(b.date,a.date) || compare(a.id,b.id));
      download('index.json',index);
    }
    form.append(el('h2','Export'),action('Download record JSON',() => save(false),'primary'),
      action('Download updated index.json',() => save(true)));
  }

  file.onchange = async () => {
    const source = file.files[0];
    if (!source) return;
    try {
      const data = JSON.parse(await source.text());
      if (!slug(data.id) || source.name !== data.id+'.json') throw Error('Filename must match the lowercase record ID.');
      if (!recordKeys.every(k => typeof data[k] === 'string')) throw Error('Missing or invalid record fields.');
      if (!getCategories().some(c => c.id === data.category_id)) throw Error('Add the referenced category first.');
      for (const [key,keys] of Object.entries(media)) {
        if (!Array.isArray(data[key])) throw Error('Expected an array for '+key);
        for (const item of data[key]) {
          if (key === 'videos') {
            item.source_type ??= 'embed';
            if (!['embed','self_hosted'].includes(item.source_type)) throw Error('Unknown video source type.');
          }
          if (!keys.every(k => typeof item[k] === 'string')) throw Error('Invalid fields in '+key);
        }
      }
      edit(data);
    } catch (error) {
      file.value = '';
      alert('Import failed. '+error.message);
    }
  };
  edit();
}
builder().catch(unavailable);
