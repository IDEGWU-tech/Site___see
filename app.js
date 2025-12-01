

// Welcome loading overlay (5 seconds)
document.addEventListener('DOMContentLoaded', () => {
  const loading = document.getElementById('loading-overlay');
  setTimeout(() => {
    if (loading) {
      loading.style.opacity = '0';
      setTimeout(() => loading.remove(), 400);
    }
  }, 5000);

  // Year in footer
  const year = new Date().getFullYear();
  document.getElementById('year').textContent = year;

  // Navigation buttons
  const bookingSection = document.getElementById('booking-section');
  const myBookingsSection = document.getElementById('mybookings-section');
  document.getElementById('btn-book').addEventListener('click', () => {
    bookingSection.scrollIntoView({behavior:'smooth'});
    bookingSection.classList.remove('hidden');
    myBookingsSection.classList.add('hidden');
  });
  document.getElementById('btn-mybookings').addEventListener('click', () => {
    myBookingsSection.classList.remove('hidden');
    bookingSection.classList.add('hidden');
    renderBookings();
  });
  document.getElementById('hero-book').addEventListener('click', () => {
    bookingSection.scrollIntoView({behavior:'smooth'});
    bookingSection.classList.remove('hidden');
    myBookingsSection.classList.add('hidden');
  });

  // Booking form handling with localStorage mock + optional API call
  const form = document.getElementById('booking-form');
  const responseBox = document.getElementById('booking-response');
  const locInput = document.getElementById('location');
  const mapsLink = document.getElementById('maps-link');

  // live maps link update
  if (locInput && mapsLink) {
    locInput.addEventListener('input', () => {
      const v = locInput.value.trim();
      if (!v) {
        mapsLink.classList.add('hidden');
        mapsLink.removeAttribute('href');
      } else {
        const href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v);
        mapsLink.href = href;
        mapsLink.classList.remove('hidden');
      }
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      date: form.date.value,
      time: form.time.value,
      location: form.location ? form.location.value.trim() : '',
      transport: (function(){ const t = form.querySelector('input[name="transport"]:checked'); return t ? t.value : 'none'; })(),
      guests: parseInt(form.guests.value,10) || 1,
      notes: form.notes.value.trim(),
      id: 'bk_' + Date.now()
    };

    // simple validation
    if (!data.name || !data.email || !data.date || !data.time) {
      responseBox.textContent = 'Please complete all required fields.';
      return;
    }

    // Save locally (demo) so user can see bookings without a server
    const stored = JSON.parse(localStorage.getItem('site_see_bookings') || '[]');
    stored.push(data);
    localStorage.setItem('site_see_bookings', JSON.stringify(stored));

    responseBox.textContent = 'Booking saved. Please proceed to payment.';

    // Calculate total (example: 5000 Naira per guest = ~$13.50)
    const amountInNaira = Math.round(data.guests * 5000);
    
    // Render Paystack button
    renderPaystackButton(data, amountInNaira);

    // If the user provided a location, open Google Maps directions from their current location
    if (data.location) {
      // attempt to open route (will prompt for geolocation permission)
      openRoute(data.location);
    }

    // Refresh bookings list so user can download or cancel immediately
    renderBookings();

    form.reset();
    if (mapsLink) { mapsLink.classList.add('hidden'); mapsLink.removeAttribute('href'); }
  });

  document.getElementById('cancel').addEventListener('click', () => {
    form.reset();
    responseBox.textContent = '';
  });

  // Render bookings list
  window.renderBookings = function() {
    const list = document.getElementById('bookings-list');
    list.innerHTML = '';
    const items = JSON.parse(localStorage.getItem('site_see_bookings') || '[]');
    if (items.length === 0) {
      list.innerHTML = '<p>No bookings yet.</p>';
      return;
    }
    items.reverse().forEach(b => {
      const card = document.createElement('div');
      card.className = 'booking-card';
      const meta = document.createElement('div');
      meta.className = 'booking-meta';
      const locHtml = b.location ? `<a class="maps-link" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.location)}" target="_blank" rel="noopener">${escapeHtml(b.location)}</a>` : '';
      const transportHtml = b.transport && b.transport !== 'none' ? `<div>Transport: <strong>${escapeHtml(b.transport)}</strong> - <a href="https://www.google.com/search?q=God+is+good+motors" target="_blank" rel="noopener">God is Good Motors</a></div>` : '';
      meta.innerHTML = `<strong>${escapeHtml(b.name)}</strong><span>${b.date} @ ${b.time}</span><small>${b.guests} visitor(s)</small>${locHtml}${transportHtml}`;
      const actions = document.createElement('div');
      actions.className = 'booking-actions';
      const del = document.createElement('button');
      del.className = 'btn-outline';
      del.textContent = 'Cancel';
      del.addEventListener('click', () => cancelBooking(b.id));
      actions.appendChild(del);

      // Add 'Show route' button when a location exists
      if (b.location) {
        const route = document.createElement('button');
        route.className = 'route-btn';
        route.textContent = 'Show route';
        route.addEventListener('click', () => {
          openRoute(b.location);
        });
        actions.appendChild(route);
      }
      // Download booking
      const dl = document.createElement('button');
      dl.className = 'download-btn';
      dl.textContent = 'Download';
      dl.addEventListener('click', () => downloadBooking(b));
      actions.appendChild(dl);

      // Transport request button
      if (b.transport && b.transport !== 'none') {
        const tbtn = document.createElement('button');
        tbtn.className = 'btn-outline';
        tbtn.textContent = b.transportBooked ? 'Transport requested' : 'Request Transport';
        tbtn.disabled = !!b.transportBooked;
        tbtn.addEventListener('click', () => requestTransport(b.id, b.transport));
        actions.appendChild(tbtn);
      }
      card.appendChild(meta);
      card.appendChild(actions);
      list.appendChild(card);
    });
  };

  // Download a single booking as .txt
  function downloadBooking(b) {
    const content = `Booking ID: ${b.id}\nName: ${b.name}\nEmail: ${b.email}\nDate: ${b.date}\nTime: ${b.time}\nGuests: ${b.guests}\nLocation: ${b.location || ''}\nTransport: ${b.transport || 'none'}\nNotes: ${b.notes || ''}\nPayment: ${b.paymentStatus || 'unpaid'}`;
    const blob = new Blob([content], {type:'text/plain'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `booking_${b.id}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // Request transport by calling backend stub
  async function requestTransport(bookingId, transportType) {
    const container = document.getElementById('booking-response');
    container.textContent = 'Requesting transport...';
    try {
      const res = await fetch('/backend/php/transport_booking.php', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({bookingId, transportType})
      });
      const json = await res.json();
      if (res.ok && json.status === 'ok') {
        // mark booking transportBooked flag
        const items = JSON.parse(localStorage.getItem('site_see_bookings') || '[]');
        const updated = items.map(b => b.id === bookingId ? {...b, transportBooked: true} : b);
        localStorage.setItem('site_see_bookings', JSON.stringify(updated));
        container.textContent = 'Transport requested successfully.';
        renderBookings();
      } else {
        container.textContent = 'Transport request failed.';
      }
    } catch (err) {
      container.textContent = 'Transport request error.';
    }
  }

  function cancelBooking(id) {
    const items = JSON.parse(localStorage.getItem('site_see_bookings') || '[]');
    const filtered = items.filter(i => i.id !== id);
    localStorage.setItem('site_see_bookings', JSON.stringify(filtered));
    renderBookings();
  }

  // Open route: embed on-page map when a Google Maps API key is provided; otherwise open Google Maps in a new tab
  function openRoute(destination) {
    if (!destination) {
      alert('No destination available');
      return;
    }
    const destEnc = encodeURIComponent(destination);
    const mapContainer = document.getElementById('map-embed');
    const apiKey = window.GMAPS_API_KEY;
    const canEmbed = apiKey && apiKey !== 'YOUR_GOOGLE_MAPS_API_KEY' && apiKey.trim() !== '';

    const openMapsInTab = (origin) => {
      let url = 'https://www.google.com/maps/dir/?api=1';
      if (origin) url += '&origin=' + encodeURIComponent(origin);
      url += '&destination=' + destEnc + '&travelmode=driving';
      window.open(url, '_blank');
    };

    const embedMap = (origin) => {
      if (!mapContainer) {
        // fallback to opening in new tab
        openMapsInTab(origin);
        return;
      }
      let src;
      if (origin) {
        src = `https://www.google.com/maps/embed/v1/directions?key=${apiKey}&origin=${encodeURIComponent(origin)}&destination=${destEnc}&mode=driving`;
      } else {
        // fallback to place embed showing the destination
        src = `https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${destEnc}`;
      }
      mapContainer.innerHTML = `<iframe src="${src}" allowfullscreen loading="lazy"></iframe>`;
      mapContainer.classList.remove('hidden');
      mapContainer.scrollIntoView({behavior: 'smooth'});
    };

    if (canEmbed) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((pos) => {
          const origin = pos.coords.latitude + ',' + pos.coords.longitude;
          embedMap(origin);
        }, (err) => {
          embedMap(null);
        }, {timeout: 5000});
      } else {
        embedMap(null);
      }
    } else {
      // No API key — open Google Maps in a new tab (with or without origin)
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition((pos) => {
          const origin = pos.coords.latitude + ',' + pos.coords.longitude;
          openMapsInTab(origin);
        }, (err) => {
          openMapsInTab();
        }, {timeout: 5000});
      } else {
        openMapsInTab();
      }
    }
  }

  // Paystack payment handler
  function renderPaystackButton(bookingData, amountInNaira) {
    const container = document.getElementById('payment-container');
    if (!container) return;
    
    container.innerHTML = '';
    container.classList.remove('hidden');
    
    // Check if Paystack SDK is loaded
    if (typeof PaystackPop === 'undefined') {
      container.innerHTML = '<p style="color:red">⚠️ Paystack SDK not loaded. Replace YOUR_PAYSTACK_PUBLIC_KEY in index.html.</p>';
      return;
    }

    const publicKey = window.PAYSTACK_PUBLIC_KEY;
    if (!publicKey || publicKey === 'YOUR_PAYSTACK_PUBLIC_KEY') {
      container.innerHTML = '<p style="color:red">⚠️ Paystack Public Key not set. Check index.html script tag.</p>';
      return;
    }

    const button = document.createElement('button');
    button.className = 'btn-primary';
    button.textContent = 'Pay with Paystack ₦' + amountInNaira.toLocaleString();
    button.addEventListener('click', (e) => {
      e.preventDefault();
      
      const handler = PaystackPop.setup({
        key: publicKey,
        email: bookingData.email,
        amount: amountInNaira * 100, // Paystack expects amount in kobo (cents)
        ref: bookingData.id,
        currency: 'NGN',
        onClose: () => {
          container.innerHTML = '<p style="color:var(--text-dark)">Payment window closed.</p>';
        },
        onSuccess: async (response) => {
          // Payment successful — verify with backend
          try {
            const verification = await fetch('/backend/php/verify_paystack.php', {
              method: 'POST',
              headers: {'Content-Type':'application/json'},
              body: JSON.stringify({
                reference: response.reference,
                bookingId: bookingData.id,
                amount: amountInNaira
              })
            });
            
            if (verification.ok) {
              container.innerHTML = `<div style="padding:12px;background:rgba(76,200,100,0.1);border-radius:8px;color:var(--text-dark)"><strong>✓ Payment confirmed!</strong><br>Your booking is now confirmed. A confirmation email has been sent to ${escapeHtml(bookingData.email)}.</div>`;
              updateBookingPaymentStatus(bookingData.id, 'paid');
            } else {
              container.innerHTML = '<div style="color:red">Payment verification failed. Please contact support.</div>';
            }
          } catch (err) {
            container.innerHTML = `<div style="color:red">Error: ${err.message}</div>`;
          }
        }
      });
      handler.openIframe();
    });
    
    container.appendChild(button);
  }

  // Update booking status to 'paid'
  function updateBookingPaymentStatus(bookingId, status) {
    const items = JSON.parse(localStorage.getItem('site_see_bookings') || '[]');
    const updated = items.map(b => b.id === bookingId ? {...b, paymentStatus: status} : b);
    localStorage.setItem('site_see_bookings', JSON.stringify(updated));
  }

  function escapeHtml(str){
    if (!str) return '';
    return str.replace(/[&<>"']/g, function(s){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[s];});
  }

});
