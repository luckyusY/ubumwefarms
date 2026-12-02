'use client';
import { useState } from 'react';
import { CATEGORIES, img } from '@/lib/site';

// Categories that are produce, not animals: no age, sex or weight fields.
const PRODUCE = ['mushrooms'];

const EMPTY = {
  name: '', category: 'rabbits', breed: '', age: '', sex: '', weight: '',
  price: '', unit: 'each', quantity: 1, description: '', images: [], featured: false, available: true,
};

// Phone photos are often 4-10 MB. Shrink them in the browser before upload so they
// go up quickly on mobile data. Falls back to the original file if anything fails.
async function shrink(file, maxSide = 1600) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1.5e6) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

async function uploadPhoto(file) {
  const signRes = await fetch('/api/upload', { method: 'POST' });
  const sign = await signRes.json();
  if (!signRes.ok) throw new Error(sign.error || 'Could not start upload');
  const body = new FormData();
  body.append('file', await shrink(file));
  body.append('api_key', sign.apiKey);
  body.append('timestamp', sign.timestamp);
  body.append('folder', sign.folder);
  body.append('signature', sign.signature);
  const res = await fetch(sign.url, { method: 'POST', body });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Photo upload failed');
  return data.secure_url;
}

export default function AnimalForm({ animal, onCancel, onSaved }) {
  const isNew = !animal._id;
  const [form, setForm] = useState({ ...EMPTY, ...animal });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState('');
  const [error, setError] = useState('');
  const isProduce = PRODUCE.includes(form.category);
  const set = (k) => (e) =>
    setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  function setCategory(e) {
    const category = e.target.value;
    // Mushrooms are sold by weight; animals one by one.
    const unit = PRODUCE.includes(category) ? 'kg' : form.unit === 'kg' ? 'each' : form.unit;
    setForm({ ...form, category, unit });
  }

  async function addPhotos(e) {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    setError('');
    let failed = 0;
    for (let i = 0; i < files.length; i++) {
      setUploading(`Uploading ${i + 1} of ${files.length}…`);
      try {
        const url = await uploadPhoto(files[i]);
        // Add each photo as soon as it is up, so one failure does not lose the others.
        setForm((f) => ({ ...f, images: [...f.images, url] }));
      } catch {
        failed++;
      }
    }
    setUploading('');
    if (failed) setError(`${failed} photo${failed > 1 ? 's' : ''} could not be uploaded. Check your connection and try again.`);
  }

  const removePhoto = (src) => setForm((f) => ({ ...f, images: f.images.filter((s) => s !== src) }));
  const makeMain = (src) => setForm((f) => ({ ...f, images: [src, ...f.images.filter((s) => s !== src)] }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = { ...form, price: Number(form.price), quantity: Number(form.quantity) };
      if (isProduce) Object.assign(body, { age: '', sex: '', weight: '' });
      const res = await fetch(isNew ? '/api/animals' : `/api/animals/${animal._id}`, {
        method: isNew ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save');
      onSaved(form.name);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="panel" onSubmit={submit} style={{ maxWidth: 720, margin: '0 auto' }}>
      <h2>{isNew ? 'Add a product' : `Edit ${animal.name}`}</h2>
      <p>Only the name, category and price are required.</p>

      <div className="field">
        <span className="label">Photos</span>
        <p className="hint">The first photo is the main one customers see. Tap ★ to make a photo the main one.</p>
        <div className="uploads">
          {form.images.map((src, i) => (
            <div className={`upload ${i === 0 ? 'main' : ''}`} key={src}>
              <img src={img(src, 200)} alt="" />
              {i === 0 ? (
                <span className="main-tag">Main</span>
              ) : (
                <button type="button" className="make-main" aria-label="Make this the main photo" onClick={() => makeMain(src)}>★</button>
              )}
              <button type="button" aria-label="Remove photo" onClick={() => removePhoto(src)}>×</button>
            </div>
          ))}
          <label className="add-photo">
            {uploading || '+ Add photos'}
            <input type="file" accept="image/*" multiple onChange={addPhotos} disabled={Boolean(uploading)} />
          </label>
        </div>
      </div>

      <div className="row2">
        <div className="field">
          <label htmlFor="a-name">Name</label>
          <input id="a-name" type="text" required placeholder={isProduce ? 'Fresh mushrooms' : 'Breeding rabbit, white'} value={form.name} onChange={set('name')} />
        </div>
        <div className="field">
          <label htmlFor="a-cat">Category</label>
          <select id="a-cat" value={form.category} onChange={setCategory}>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}
          </select>
        </div>
      </div>

      <div className="row3">
        <div className="field">
          <label htmlFor="a-price">Price (RWF)</label>
          <input id="a-price" type="number" min="0" required inputMode="numeric" value={form.price} onChange={set('price')} />
        </div>
        <div className="field">
          <label htmlFor="a-unit">Price is for</label>
          <select id="a-unit" value={form.unit} onChange={set('unit')}>
            <option value="each">One (each)</option>
            <option value="kg">1 kg</option>
            <option value="tray">1 tray</option>
            <option value="pair">1 pair</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="a-qty">{form.unit === 'kg' ? 'Kg available' : 'How many available'}</label>
          <input id="a-qty" type="number" min="0" inputMode="numeric" value={form.quantity} onChange={set('quantity')} />
        </div>
      </div>
      <p className="hint">Set the amount to 0 to show the product as sold out.</p>

      {isProduce ? (
        <div className="field">
          <label htmlFor="a-breed">Variety</label>
          <input id="a-breed" type="text" placeholder="Oyster mushroom" value={form.breed} onChange={set('breed')} />
        </div>
      ) : (
        <>
          <div className="row3">
            <div className="field">
              <label htmlFor="a-breed">Breed</label>
              <input id="a-breed" type="text" value={form.breed} onChange={set('breed')} />
            </div>
            <div className="field">
              <label htmlFor="a-age">Age</label>
              <input id="a-age" type="text" placeholder="3 months" value={form.age} onChange={set('age')} />
            </div>
            <div className="field">
              <label htmlFor="a-sex">Sex</label>
              <select id="a-sex" value={form.sex} onChange={set('sex')}>
                <option value="">Not set</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label htmlFor="a-weight">Weight</label>
            <input id="a-weight" type="text" placeholder="2.5 kg" value={form.weight} onChange={set('weight')} />
          </div>
        </>
      )}

      <div className="field">
        <label htmlFor="a-desc">Description</label>
        <textarea id="a-desc" rows={6} value={form.description} onChange={set('description')} />
      </div>

      <div className="field">
        <label className="check">
          <input type="checkbox" checked={form.available} onChange={set('available')} /> Show on the website
        </label>
        <label className="check">
          <input type="checkbox" checked={form.featured} onChange={set('featured')} /> Feature at the top
        </label>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="hero-actions">
        <button className="btn btn-carrot" disabled={busy || Boolean(uploading)}>{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" className="btn btn-plain" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
