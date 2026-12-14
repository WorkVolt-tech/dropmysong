import { supabase } from './supabaseClient.js';

const codeElement = document.querySelector('#pairCode');
const statusElement = document.querySelector('#pairStatus');
const renewButton = document.querySelector('#newCode');
const STORAGE_KEY = 'dropmysong_fire_tv_secret';
let currentSecret = '';
let pairTimer = 0;
let checking = false;

function status(text, error = false) {
  statusElement.textContent = text;
  statusElement.style.color = error ? '#ff9fa6' : '#90d8ff';
}
async function lookup(secret) {
  const { data, error } = await supabase.rpc('get_dropmysong_tv_pair', { p_secret: secret });
  if (error) throw error;
  return data;
}
function openKaraoke() {
  location.replace('./karaoke.html?tv=1');
}
async function checkPairing() {
  if (!currentSecret || checking) return;
  checking = true;
  try {
    const pair = await lookup(currentSecret);
    if (pair?.paired && pair.event_id) {
      clearInterval(pairTimer);
      status('Connected to ' + (pair.name || 'your event') + '!');
      openKaraoke();
    } else if (!pair) {
      clearInterval(pairTimer);
      currentSecret = '';
      localStorage.removeItem(STORAGE_KEY);
      await newCode();
    } else {
      status('Waiting for the DJ to enter this code…');
    }
  } catch (error) {
    status('Connection interrupted. Retrying automatically.', true);
    console.warn('TV pairing status:', error);
  } finally {
    checking = false;
  }
}

async function newCode() {
  clearInterval(pairTimer);
  currentSecret = '';
  codeElement.textContent = '······';
  renewButton.disabled = true;
  status('Creating a new pairing code…');
  try {
    const { data, error } = await supabase.rpc('create_dropmysong_tv_pair');
    if (error || !data?.[0]?.device_secret) throw error || new Error('Could not create pairing code');
    currentSecret = data[0].device_secret;
    localStorage.setItem(STORAGE_KEY, currentSecret);
    codeElement.textContent = data[0].pairing_code;
    status('Waiting for the DJ to enter this code…');
    pairTimer = setInterval(checkPairing, 3000);
    void checkPairing();
  } catch (error) {
    status(error?.message || 'Could not reach DropMySong. Check your internet connection.', true);
  } finally {
    renewButton.disabled = false;
    renewButton.focus();
  }
}
renewButton.addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  void newCode();
});

(async () => {
  const storedSecret = localStorage.getItem(STORAGE_KEY);
  if (storedSecret) {
    try {
      const pair = await lookup(storedSecret);
      if (pair?.paired && pair.event_id) {
        openKaraoke();
        return;
      }
      if (pair) {
        const { data, error } = await supabase.rpc('get_dropmysong_tv_code', { p_secret: storedSecret });
        if (!error && data?.pairing_code) {
          currentSecret = storedSecret;
          codeElement.textContent = data.pairing_code;
          status('Waiting for the DJ to enter this code…');
          pairTimer = setInterval(checkPairing, 3000);
          return;
        }
      }
    } catch (error) { console.warn('Previous TV code expired or disconnected:', error); }
  }
  await newCode();
})();
