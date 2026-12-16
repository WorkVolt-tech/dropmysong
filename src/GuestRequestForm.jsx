import React, { useEffect, useRef, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { getOrCreateGuestToken, isHttpUrl } from '../js/common.js';
import { getLinkPreview } from '../js/linkPreview.js';
import { mergeKaraokeCatalog } from '../js/karaokeSuggestions.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, VAPID_PUBLIC_KEY, ETRANSFER_EMAIL } from '../js/config.js';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
const messages = {
  en: { artist:'Artist',song:'Song',url:'Song link (optional)',name:'Your name',message:'Dedication (optional)',submit:'Submit request',karaoke:'Karaoke',songRequest:'Song request',tip:'Tip',noTip:'No tip',payment:'Payment method',paypal:'PayPal',etransfer:'Interac e-Transfer',sender:'Exact e-transfer sender name',required:'A tip is required for this event.',missing:'Enter an artist and song, or use the full request page for a song link.',nameRequired:'Singer name is required.',paymentRequired:'Choose a payment method.',senderRequired:'Enter the name used for the transfer.',sending:'Submitting…',success:'Request received!',pending:'Waiting for DJ',error:'Could not submit your request.',paypalOpen:'Continue to PayPal',full:'Open full guest page',paused:'Requests are currently paused.',status:'Your request status',tipInfo:'Tips are confirmed by the DJ or PayPal.',checkoutError:'PayPal checkout could not start. Open your request page to retry.',retry:'Retry PayPal checkout',paid:'Payment confirmed',pendingPay:'Payment awaiting confirmation',ready:'You’re up! Please come to the DJ area.',enableAlert:'Enable karaoke alerts',alertsEnabled:'Karaoke alerts enabled' },
  fr: { artist:'Artiste',song:'Chanson',url:'Lien de chanson (facultatif)',name:'Votre nom',message:'Dédicace (facultatif)',submit:'Envoyer la demande',karaoke:'Karaoké',songRequest:'Demande de chanson',tip:'Pourboire',noTip:'Sans pourboire',payment:'Mode de paiement',paypal:'PayPal',etransfer:'Virement Interac',sender:'Nom exact de l’expéditeur',required:'Un pourboire est requis pour cet événement.',missing:'Indiquez l’artiste et la chanson, ou utilisez la page complète pour un lien.',nameRequired:'Le nom du chanteur est obligatoire.',paymentRequired:'Choisissez un mode de paiement.',senderRequired:'Indiquez le nom utilisé pour le virement.',sending:'Envoi…',success:'Demande reçue !',pending:'En attente du DJ',error:'Impossible d’envoyer la demande.',paypalOpen:'Continuer vers PayPal',full:'Ouvrir la page complète',paused:'Les demandes sont en pause.',status:'Statut de votre demande',tipInfo:'Les pourboires sont confirmés par le DJ ou PayPal.',checkoutError:'Impossible d’ouvrir PayPal. Ouvrez la page de demande pour réessayer.',retry:'Réessayer le paiement PayPal',paid:'Paiement confirmé',pendingPay:'Paiement en attente de confirmation',ready:'À votre tour ! Présentez-vous au DJ.',enableAlert:'Activer les alertes karaoké',alertsEnabled:'Alertes karaoké activées' },
};
const initial = { artist:'',song:'',url:'',name:'',message:'',sender:'' };
function sortCatalog(rows) {
  return [...rows].sort((a,b)=>a.artist.localeCompare(b.artist,undefined,{sensitivity:'base'}) || a.song.localeCompare(b.song,undefined,{sensitivity:'base'}));
}
export default function GuestRequestForm({ event, slug, language }) {
  const t = messages[language === 'fr' ? 'fr' : 'en'];
  const [mode,setMode] = useState('song');
  const [fields,setFields] = useState(initial);
  const [amount,setAmount] = useState(0);
  const [method,setMethod] = useState('');
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState('');
  const [returnProcessing,setReturnProcessing] = useState(false);
  const [request,setRequest] = useState(null);
  const [status,setStatus] = useState('');
  const [paymentStatus,setPaymentStatus] = useState('');
  const [refundState,setRefundState] = useState('none');
  const [options,setOptions] = useState(null);
  const [preview,setPreview] = useState(null);
  const [previewBusy,setPreviewBusy] = useState(false);
  const [readyMessage,setReadyMessage] = useState('');
  const [onMyWay,setOnMyWay] = useState(false);
  const [approvedCatalog,setApprovedCatalog] = useState([]);
  const [sortedCatalog,setSortedCatalog] = useState(() => sortCatalog(mergeKaraokeCatalog()));
  const [catalogOpen,setCatalogOpen] = useState(true);
  const [catalogSearch,setCatalogSearch] = useState('');
  const [catalogSelected,setCatalogSelected] = useState(null);
  const [catalogError,setCatalogError] = useState('');
  const [notificationsEnabled,setNotificationsEnabled] = useState(() => typeof Notification !== 'undefined' && Notification.permission === 'granted');
  const announcedVersion = useRef(null);
  const acknowledgedAt = useRef(0);
  const acknowledgmentRequestId = useRef(null);
  const guestUrl = new URL('/index.html',window.location.origin);
  guestUrl.searchParams.set('event',slug);
  const guestHref = guestUrl.pathname+guestUrl.search;
  useEffect(() => {
    let active=true;
    supabase.rpc('list_dropmysong_karaoke_catalog',{p_event_id:event.id})
      .then(({data,error})=>{
        if(!active)return;
        setCatalogError(error?.message||'');
        const rows=error?[]:(data||[]);
        setApprovedCatalog(rows);
        setSortedCatalog(sortCatalog(mergeKaraokeCatalog(rows)));
      });
    return ()=>{active=false;};
  },[event.id]);

  useEffect(() => {
    let active = true;
    let checking = false;
    const refresh = async () => {
      if (checking) return;
      checking = true;
      try {
        const [opt,vis] = await Promise.all([
          supabase.from('dropmysong_event_options')
            .select('requests_enabled,karaoke_enabled,tips_enabled,tip_options,paypal_enabled,etransfer_enabled')
            .eq('id',event.id).limit(1),
          supabase.rpc('get_event_tip_visibility',{p_event_id:event.id}),
        ]);
        if (!active || opt.error || vis.error) return;
        const o = opt.data?.[0] || {};
        const next = {
          requests_enabled:o.requests_enabled ?? event.requests_enabled,
          karaoke_enabled:o.karaoke_enabled ?? event.karaoke_enabled,
          tips_enabled:o.tips_enabled ?? event.tips_enabled,
          tips_visible:vis.data?.[0]?.tips_visible !== false,
          tip_options:Array.isArray(o.tip_options) ? o.tip_options : [5,10,15,20],
          paypal_enabled:o.paypal_enabled === true,
          etransfer_enabled:o.etransfer_enabled === true,
        };
        setOptions(previous => previous && JSON.stringify(previous)===JSON.stringify(next) ? previous : next);
      } catch (error) {
        console.debug('Guest payment settings refresh failed:',error?.message||error);
      } finally { checking = false; }
    };
    const channel = supabase.channel('dropmysong-event-settings-'+event.id)
      .on('broadcast',{event:'settings-updated'},refresh).subscribe();
    const timer = setInterval(refresh,6000);
    const onVisible = () => { if (!document.hidden) refresh(); };
    document.addEventListener('visibilitychange',onVisible);
    refresh();
    return () => {
      active=false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange',onVisible);
      supabase.removeChannel(channel);
    };
  },[event.id,event.tips_enabled]);

  useEffect(() => {
    // Rehydrate the existing request record without issuing any duplicate INSERT.
    try {
      const last=JSON.parse(localStorage.getItem('dropmysong_last_'+slug)||'null');
      if (last?.id) {
        setRequest(last);
        setStatus(last.status||'pending');
        setPaymentStatus(last.payment_status||'');
      } else {
        setRequest(null);setStatus('');setPaymentStatus('');
      }
    } catch { setRequest(null);setStatus('');setPaymentStatus(''); }
  }, [slug]);

  useEffect(() => {
    if (!request?.id) return;
    if (acknowledgmentRequestId.current !== request.id) {
      acknowledgmentRequestId.current = request.id;
      acknowledgedAt.current = 0;
      announcedVersion.current = null;
    }
    let active=true;
    let checking=false;
    const refresh=async () => {
      if (checking) return;
      checking=true;
      try {
        const token=getOrCreateGuestToken();
        const {data}=await supabase.rpc('get_request_status',{p_request_id:request.id,p_guest_token:token});
        if (!active || !data?.[0]) return;
        const row=data[0];
        setStatus(row.status || '');
        setPaymentStatus(row.payment_status || '');
        if (request.payment_method === 'paypal') {
          const result=await supabase.rpc('get_guest_refund_status',{
            p_request_id:request.id,p_guest_token:token,
          });
          if (!active) return;
          if (!result.error && result.data?.length) {
            setPaymentStatus(result.data[0].payment_status || '');
            setRefundState(result.data[0].refund_state || 'none');
          }
        }
        if ((request.request_type||'song')==='karaoke' && row.status==='playing') {
          // Read the server acknowledgment BEFORE deciding whether to alert.
          // The confirmation itself changes updated_at; it is not a new call.
          const ack=await supabase.rpc('get_karaoke_arrival',{p_request_id:request.id,p_guest_token:token});
          if (!active || ack.error) return;
          if (ack.data) {
            acknowledgedAt.current = Math.max(acknowledgedAt.current, Date.parse(row.updated_at || '') || Date.parse(ack.data) || 0);
            announcedVersion.current = row.updated_at;
            setOnMyWay(true);
            setReadyMessage('');
          } else if (acknowledgedAt.current && (!row.updated_at || Date.parse(row.updated_at) <= acknowledgedAt.current)) {
            // Ignore a stale response that was requested before confirmation.
            setOnMyWay(true);
            setReadyMessage('');
          } else {
            // A subsequent explicit DJ call resets singer_confirmed_at.
            acknowledgedAt.current = 0;
            setOnMyWay(false);
            if (announcedVersion.current!==row.updated_at) {
              announcedVersion.current=row.updated_at;
              setReadyMessage(messages[language==='fr'?'fr':'en'].ready);
              if (typeof Notification!=='undefined' && Notification.permission==='granted') {
                try { new Notification('DropMySong 🎤',{body:messages[language==='fr'?'fr':'en'].ready,tag:'dms-ready-'+request.id}); } catch { /* in-page alert remains visible */ }
              }
            }
          }
        } else {
          setOnMyWay(false);
          setReadyMessage('');
        }
      } finally { checking=false; }
    };
    void refresh();
    const channel=supabase.channel('react-guest-'+request.id).on('postgres_changes',{event:'UPDATE',schema:'public',table:'song_requests',filter:'id=eq.'+request.id},refresh).subscribe();
    const timer=window.setInterval(refresh,4000);
    return () => { active=false;window.clearInterval(timer);supabase.removeChannel(channel); };
  },[request?.id,language]);

  useEffect(() => {
    const url=fields.url.trim();
    if (!url || !isHttpUrl(url)) { setPreview(null);setPreviewBusy(false);return; }
    let active=true;
    setPreviewBusy(true);
    const timer=window.setTimeout(() => {
      getLinkPreview(url, { title:fields.song,subtitle:fields.artist }).then(data=>{
        if(!active) return;
        setPreview(data);
        // Do not override artist/title explicitly typed by the guest.
        setFields(old=>old.url.trim()===url ? ({
          ...old,
          artist:old.artist || (data?.artistName && data.artistName!=='Artist not provided' ? data.artistName.slice(0,120) : ''),
          song:old.song || (data?.trackTitle && data.trackTitle!=='Linked song' ? data.trackTitle.slice(0,160) : ''),
        }):old);
      }).catch(()=>{if(active)setPreview(null);}).finally(()=>{if(active)setPreviewBusy(false);});
    },500);
    return ()=>{active=false;window.clearTimeout(timer);};
  },[fields.url]);

  function pushKey(value) {
    const base64=(value+'='.repeat((4-value.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/');
    return Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
  }

  async function enableKaraokeAlerts() {
    if (typeof Notification==='undefined' || !window.isSecureContext) return;
    const permission=await Notification.requestPermission();
    setNotificationsEnabled(permission==='granted');
    if (permission!=='granted' || !request?.id || !('serviceWorker' in navigator) || !('PushManager' in window)) return;
    try {
      const registration=await navigator.serviceWorker.ready;
      let subscription=await registration.pushManager.getSubscription();
      if (!subscription) subscription=await registration.pushManager.subscribe({
        userVisibleOnly:true,applicationServerKey:pushKey(VAPID_PUBLIC_KEY),
      });
      const details=subscription.toJSON();
      const {error}=await supabase.from('push_subscriptions').insert({
        request_id:request.id,guest_token:getOrCreateGuestToken(),
        endpoint:details.endpoint,p256dh:details.keys?.p256dh,auth:details.keys?.auth,
        language,page_url:location.href,
      });
      if(error) throw error;
      localStorage.setItem('dropmysong_push_request_'+slug,request.id);
      setNotice(t.alertsEnabled);
    } catch(error) {
      setNotice(error?.message||t.error);
    }
  }

  const change=(key,value)=>{
    setFields(old=>({
      ...old,[key]:value,
      ...(catalogSelected && key!=='url' && ['artist','song'].includes(key) &&
        value!==catalogSelected[key] && old.url===(catalogSelected.video_url || '') ? {url:''} : {}),
    }));
    if (catalogSelected && ['artist','song','url'].includes(key) &&
      value!==(catalogSelected[key==='url'?'video_url':key] || '')) setCatalogSelected(null);
  };
  const catalogMatches=sortedCatalog.filter(row=>{
    const q=catalogSearch.trim().toLocaleLowerCase();
    return !q || `${row.artist} ${row.song}`.toLocaleLowerCase().includes(q);
  });
  function chooseCatalogSong(row){
    setMode('karaoke');
    setFields(old=>({...old,artist:row.artist,song:row.song,url:row.video_url || ''}));
    setCatalogSelected(row);
    setCatalogOpen(false);
  }
  function switchRequestMode(type) {
    if(type==='song' && catalogSelected) {
      setFields(old=>({...old,url:old.url===(catalogSelected.video_url || '')?'':old.url}));
      setCatalogSelected(null);
      setCatalogOpen(false);
    }
    setMode(type);
  }
  const visible=options?.tips_visible !== false;
  const required=visible && !!options?.tips_enabled;
  const enabled=mode==='karaoke'?options?.karaoke_enabled !== false:options?.requests_enabled !== false;

  useEffect(() => {
    if (options?.requests_enabled === false && options?.karaoke_enabled !== false && mode !== 'karaoke') {
      setMode('karaoke');
    } else if (options?.karaoke_enabled === false && options?.requests_enabled !== false && mode !== 'song') {
      setMode('song');
    }
  }, [options?.requests_enabled, options?.karaoke_enabled, mode]);

  useEffect(() => {
    if (options?.tips_visible === false) { setAmount(0); setMethod(''); }
  }, [options?.tips_visible]);

  useEffect(() => {
    const params=new URLSearchParams(window.location.search);
    const mode=params.get('paypal');
    if (!mode) return;
    const clean=() => {
      const url=new URL(window.location.href);
      for(const key of ['paypal','request','token','PayerID']) url.searchParams.delete(key);
      window.history.replaceState({},'',url);
    };
    if(mode==='cancel') {
      setNotice(language==='fr'?'Paiement annulé. Vous pouvez réessayer.':'Payment cancelled. You can try again.');
      clean();
      return;
    }
    if(mode!=='return') return;
    const id=params.get('request'),order=params.get('token');
    if(!id||!order) {
      setNotice(t.checkoutError);clean();return;
    }
    let active=true;
    setReturnProcessing(true);
    (async()=>{
      try {
        const response=await fetch(SUPABASE_URL+'/functions/v1/paypal-payment',{
          method:'POST',
          headers:{'Content-Type':'application/json',apikey:SUPABASE_ANON_KEY,Authorization:'Bearer '+SUPABASE_ANON_KEY},
          body:JSON.stringify({action:'capture',request_id:id,order_id:order,guest_token:getOrCreateGuestToken(),language}),
        });
        const data=await response.json().catch(()=>null);
        if(!response.ok||!data?.confirmed) throw Error(data?.error||t.checkoutError);
        if(active){setPaymentStatus('confirmed');setNotice(t.paid);}
      }catch(error){if(active)setNotice(error?.message||t.checkoutError);}
      finally{if(active)setReturnProcessing(false);clean();}
    })();
    return ()=>{active=false;};
  },[slug]);

  async function openPayPal(savedRequest) {
    const token=getOrCreateGuestToken();
    const response=await fetch(SUPABASE_URL+'/functions/v1/paypal-payment',{
      method:'POST',
      headers:{'Content-Type':'application/json',apikey:SUPABASE_ANON_KEY,Authorization:'Bearer '+SUPABASE_ANON_KEY},
      body:JSON.stringify({action:'create',request_id:savedRequest.id,guest_token:token,language}),
    });
    const result=await response.json().catch(()=>null);
    if(!response.ok||(!result?.approve_url&&!result?.confirmed)) throw Error(result?.error||t.checkoutError);
    if(result.confirmed) {setPaymentStatus('confirmed');return;}
    window.location.assign(result.approve_url);
  }

  async function confirmArrival() {
    if (!request?.id || status!=='playing') return;
    setBusy(true);
    try {
      const {data,error}=await supabase.rpc('confirm_karaoke_arrival',{
        p_request_id:request.id,p_guest_token:getOrCreateGuestToken(),
      });
      if (error || !data) throw Error(error?.message || t.error);
      acknowledgedAt.current = Math.max(acknowledgedAt.current, Date.parse(data) || Date.now());
      setOnMyWay(true);
      setReadyMessage('');
      // Notification cleanup must not delay the confirmation UI on devices
      // where the service worker is not yet ready.
      void (async () => {
        try {
          const registration = await navigator.serviceWorker?.ready;
          const notifications = await registration?.getNotifications?.({tag:'karaoke-'+request.id});
          notifications?.forEach(notification=>notification.close());
        } catch { /* confirmation is still saved */ }
      })();
      setNotice(language==='fr'?'✓ Confirmé — en route!':'✓ Confirmed — On My Way!');
    } catch(error){setNotice(error.message||t.error);}
    finally{setBusy(false);}
  }

  async function cancelCurrentRequest() {
    if (!request?.id || busy || returnProcessing || Number(request.tip_amount||0)>0 || !['pending','cant_find','accepted'].includes(status||'pending')) return;
    if (!window.confirm(language==='fr'?'Annuler cette demande ?':'Cancel this request?')) return;
    setBusy(true);
    try {
      const {data,error}=await supabase.rpc('cancel_guest_request',{
        p_request_id:request.id,p_guest_token:getOrCreateGuestToken(),
      });
      if (error || !data) throw Error(error?.message || (language==='fr'?'Annulation impossible.':'Cannot cancel this request.'));
      setStatus('rejected');
      setNotice(language==='fr'?'Votre demande a été annulée.':'Your request was cancelled.');
      localStorage.setItem('dropmysong_last_'+slug,JSON.stringify({...request,status:'rejected'}));
    } catch(error){setNotice(error.message||t.error);}
    finally{setBusy(false);}
  }

  async function retryPayPal() {
    if (!request || busy || returnProcessing) return;
    setBusy(true);setNotice('');
    try { await openPayPal(request); }
    catch(error) { setNotice(error?.message||t.checkoutError); }
    finally { setBusy(false); }
  }

  async function submit(e) {
    e.preventDefault();
    setNotice('');
    if (!options || !enabled) return;
    const artist=fields.artist.trim(), song=fields.song.trim(), name=fields.name.trim();
    const url=fields.url.trim();
    if ((!artist || !song) && !url) return setNotice(t.missing);
    if (url&&!isHttpUrl(url)) return setNotice(language==='fr'?'Lien invalide. Utilisez une adresse https:// valide.':'Invalid link. Please enter a valid https:// URL.');
    // Mirror the original guest page's metadata fallbacks for link-only requests.
    let finalArtist=artist, finalSong=song;
    if (url&&(!finalArtist||!finalSong)) {
      const metadata=preview?.url===url?preview:await getLinkPreview(url,{title:song,subtitle:artist});
      if (metadata?.needsManualMetadata || !metadata?.trackTitle) {
        setNotice(language==='fr'
          ? 'Titre YouTube introuvable. Entrez le nom de l’artiste et de la chanson.'
          : 'YouTube title unavailable. Enter the artist and song manually.');
        return;
      }
      finalArtist ||= metadata?.artistName || '';
      finalSong ||= metadata?.trackTitle || '';
    }
    if (!finalArtist || !finalSong || /^(Artist not provided|Linked song)$/i.test(finalArtist) || /^(watch|Linked song|Song from link)$/i.test(finalSong)) {
      return setNotice(language==='fr'?'Entrez un véritable artiste et titre.':'Enter the actual artist and song title.');
    }
    if (mode==='karaoke'&&!name) return setNotice(t.nameRequired);
    if (required&&!amount) return setNotice(t.required);
    if (amount&&!method) return setNotice(t.paymentRequired);
    if (amount&&method==='etransfer'&&!fields.sender.trim()) return setNotice(t.senderRequired);
    setBusy(true);
    try {
      const id=crypto.randomUUID();
      const token=getOrCreateGuestToken();
      const payload={
        id,event_id:event.id,request_type:mode,artist:finalArtist.slice(0,120),song:finalSong.slice(0,160),
        song_url:url||null,requester_name:name?name.slice(0,80):null,message:fields.message.trim().slice(0,200)||null,
        tip_amount:amount||null,payment_method:amount?method:null,
        payment_status:amount?'pending':'not_required',
        payment_sender_name:method==='etransfer'?fields.sender.trim().slice(0,120):null,guest_token:token,
      };
      const {error}=await supabase.from('song_requests').insert(payload);
      if(error) throw error;
      const saved={id,artist:payload.artist,song:payload.song,request_type:mode,tip_amount:payload.tip_amount,payment_method:payload.payment_method,payment_status:payload.payment_status,etransfer_email:ETRANSFER_EMAIL};
      localStorage.setItem('dropmysong_last_'+slug,JSON.stringify(saved));
      announcedVersion.current=null;setReadyMessage('');setOnMyWay(false);setRequest(saved);setStatus('pending');setPaymentStatus(saved.payment_status);setFields(initial);setPreview(null);setCatalogSelected(null);setCatalogOpen(false);setNotice(t.success);
      if(amount&&method==='paypal'){
        // The established PayPal backend returns to index.html for verified capture.
        await openPayPal(saved);
      }
    } catch(error) {setNotice(error?.message||t.error);}
    finally {setBusy(false);}
  }
  return <section className="react-guest-form" aria-label={t.songRequest}>
    <div className="request-types">
      <button type="button" className={mode==='song'?'active':''} onClick={()=>switchRequestMode('song')}>{t.songRequest}</button>
      {options?.karaoke_enabled !== false && <button type="button" className={mode==='karaoke'?'active':''} onClick={()=>switchRequestMode('karaoke')}>{t.karaoke}</button>}
    </div>
    {options?.karaoke_enabled!==false && <div className="react-karaoke-catalog">
      <button type="button" className="react-karaoke-catalog-toggle" aria-expanded={catalogOpen} onClick={()=>setCatalogOpen(!catalogOpen)}>
        <strong>🎤 {language==='fr'?'Karaokés populaires':'Popular karaoke picks'}</strong>
        <small>{language==='fr'? `${sortedCatalog.length} vidéos · choisis une chanson` : `${sortedCatalog.length} videos · choose a song`}</small>
        <span aria-hidden="true">{catalogOpen?'⌃':'⌄'}</span>
      </button>
      {catalogOpen&&<div className="react-karaoke-catalog-body">
        <div className="react-karaoke-catalog-search">
          <input type="search" maxLength={120} value={catalogSearch} onChange={e=>setCatalogSearch(e.target.value)}
            aria-label={language==='fr'?'Recherche de chansons':'Search karaoke songs'}
            placeholder={language==='fr'?'Artiste ou chanson…':'Song or artist…'}/>
          <button type="button" onClick={()=>{setSortedCatalog(sortCatalog(mergeKaraokeCatalog(approvedCatalog)));setCatalogSearch('');}}>
            {language==='fr'?'Effacer':'Clear search'}
          </button>
        </div>
        <p className="muted">{language==='fr'
          ? `${sortedCatalog.length} chansons au choix · ${sortedCatalog.filter(row=>row.approved).length} versions approuvées TV`
          : `${sortedCatalog.length} songs to choose from · ${sortedCatalog.filter(row=>row.approved).length} TV-approved`}
          {catalogError && (language==='fr'?' · Versions TV approuvées temporairement indisponibles':' · TV-approved versions temporarily unavailable')}
        </p>
        <div className="react-karaoke-catalog-list" role="list">
          {!catalogMatches.length && <p className="muted">{language==='fr'?'Aucune vidéo karaoké correspondante. Saisis une chanson ci-dessous.':'No matching karaoke videos. Enter a song manually below.'}</p>}
          {catalogMatches.map(row=><div key={row.id} className="react-karaoke-catalog-item" role="listitem">
            <span><strong>{row.artist}</strong><small>{row.song}</small>
              <small className={row.approved?'react-karaoke-approved':''}>
                {row.approved?(language==='fr'?'✓ Version approuvée TV':'✓ TV-approved version'):
                  (language==='fr'?'Vidéo karaoké liée · lecture TV à vérifier':'Karaoke video linked · TV not yet verified')}
              </small>
            </span>
            <button type="button" onClick={()=>chooseCatalogSong(row)}>{language==='fr'?'Choisir':'Choose'}</button>
          </div>)}
        </div>
      <p className="muted">{language==='fr'
        ? 'Choisis une vidéo karaoké ou saisis une chanson manuellement ci-dessous.'
        : 'Choose a karaoke video or enter a song manually below.'}</p>
      </div>}
    </div>}
    {mode==='karaoke' && catalogSelected && <p className="react-karaoke-catalog-selected" role="status">
      ✓ {catalogSelected.song} — {catalogSelected.artist}
      {!catalogSelected.approved && <small>{language==='fr'?' · Lecture TV à vérifier':' · TV playback not yet verified'}</small>}
      <button type="button" onClick={()=>{setCatalogSelected(null);setFields(old=>({...old,url:old.url===(catalogSelected.video_url || '')?'':old.url}));setCatalogOpen(true);}}>
        {language==='fr'?'Changer':'Change'}
      </button>
    </p>}
    {!options ? <p><a href={guestHref}>{t.full} →</a></p> : !enabled ? <p role="status">{t.paused}</p> :
    <form onSubmit={submit}>
      <label>{t.artist}<input required={!fields.url.trim()} maxLength={120} value={fields.artist} onChange={e=>change('artist',e.target.value)}/></label>
      <label>{t.song}<input required={!fields.url.trim()} maxLength={160} value={fields.song} onChange={e=>change('song',e.target.value)}/></label>
      {(!catalogSelected || !catalogSelected.video_url) && <label>{t.url}<input type="url" maxLength={2000} placeholder="https://www.youtube.com/watch?v=…" value={fields.url} onChange={e=>change('url',e.target.value)}/></label>}
      {previewBusy&&<p role="status" className="muted">{language==='fr'?'Recherche de la chanson…':'Looking up song information…'}</p>}
      {(!catalogSelected || !catalogSelected.video_url)&&preview&&fields.url.trim()===preview.url&&<div className="react-link-preview">
        {preview.imageUrl&&<img src={preview.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer"/>}
        <div><strong>{preview.trackTitle||preview.title}</strong><p>{preview.artistName||preview.providerName}</p><small>{preview.providerName}</small></div>
      </div>}
      <label>{t.name}<input required={mode==='karaoke'} maxLength={80} value={fields.name} onChange={e=>change('name',e.target.value)}/></label>
      <label>{t.message}<textarea maxLength={200} value={fields.message} onChange={e=>change('message',e.target.value)}/></label>
      {visible && <fieldset><legend>{t.tip}{required?' *':''}</legend>
        <div className="react-tip-options">{!required&&<button type="button" className={!amount?'selected':''} onClick={()=>{setAmount(0);setMethod('');}}>{t.noTip}</button>}
        {options.tip_options.filter(x=>Number.isFinite(Number(x))&&Number(x)>0).map(x=><button key={x} type="button" className={amount===Number(x)?'selected':''} onClick={()=>setAmount(Number(x))}>${Number(x)}</button>)}</div>
        {amount>0&&<><label>{t.payment}<select required value={method} onChange={e=>setMethod(e.target.value)}><option value="">—</option>{options.paypal_enabled&&<option value="paypal">{t.paypal}</option>}{options.etransfer_enabled&&<option value="etransfer">{t.etransfer}</option>}</select></label>
        {method==='etransfer'&&<><p>{ETRANSFER_EMAIL}</p><label>{t.sender}<input required maxLength={120} value={fields.sender} onChange={e=>change('sender',e.target.value)}/></label></>}</>}
        <p className="muted">{t.tipInfo}</p>
      </fieldset>}
      <button className="module-link" type="submit" disabled={busy}>{busy?t.sending:t.submit}</button>
    </form>}
    {returnProcessing&&<p role="status" className="form-feedback">{language==='fr'?'Vérification du paiement PayPal…':'Verifying PayPal payment…'}</p>}
    {notice&&<p role="status" className="form-feedback">{notice}</p>}
    {request?.payment_method==='paypal'&&status==='rejected'&&
      <p className="form-feedback" role="status">
        {paymentStatus==='refunded'
          ? (language==='fr'?'✓ Remboursement PayPal confirmé':'✓ PayPal refund confirmed')
          : paymentStatus==='refund_pending'
            ? (language==='fr'?'Remboursement PayPal en cours':'PayPal refund processing')
            : (language==='fr'?'Demande refusée':'Request rejected')}
      </p>}
    {readyMessage&&!onMyWay&&<div className="form-feedback karaoke-ready-alert" role="alert">🎤 {readyMessage}<button type="button" className="module-link" disabled={busy} onClick={confirmArrival}>{language==='fr'?"J'arrive!":"I'm Coming!"}</button></div>}
    {request?.request_type==='karaoke'&&status==='playing'&&onMyWay&&<p className="form-feedback" role="status">✓ {language==='fr'?'En route — confirmé':'On My Way — Confirmed'}</p>}
    {request?.request_type==='karaoke' && typeof Notification!=='undefined' && !notificationsEnabled && <button type="button" className="alert-enable" onClick={enableKaraokeAlerts}>{t.enableAlert}</button>}
    {request&&['pending','cant_find','accepted','playing'].includes(status||'pending')&&<div className="form-feedback" role="status"><strong>{t.status}: {status||t.pending}</strong><p>{request.artist} — {request.song}</p>{request.payment_method==='paypal'&&<><p>{paymentStatus==='confirmed'?t.paid:t.pendingPay}</p>{paymentStatus!=='confirmed'&&<button type="button" className="module-link" onClick={retryPayPal} disabled={busy}>{t.retry}</button>}</>}{Number(request.tip_amount||0)===0&&['pending','cant_find','accepted'].includes(status||'pending')&&<button className="alert-enable" type="button" onClick={cancelCurrentRequest} disabled={busy}>{language==='fr'?'Annuler la demande':'Cancel request'}</button>}<p><a href={guestHref}>{t.full} →</a></p></div>}
    <p className="full-guest-link"><a href={guestHref}>{t.full} →</a></p>
  </section>;
}
