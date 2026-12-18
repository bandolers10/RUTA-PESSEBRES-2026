/**
 * Controladora Principal de l'Aplicació - RUTA DELS PESSEBRES 2026
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. INICIALITZACIÓ DEL MAPA LEAFLET
  let map;
  let markersGroup;
  let isSelectingMapLocation = false;
  let mapSelectionTarget = 'add'; // 'add' | 'edit'
  let tempLocationMarker = null;

  // 1. Icones numerades segons el pessebre i si l'usuari hi ha anat o no
  function createNumberedMarkerIcon(number, isVisited) {
    if (isVisited) {
      // HI HA ANAT: Verd fosc (#0d4726) amb vora daurada i check + número
      return L.divIcon({
        className: 'custom-poster-marker-visited',
        html: `
          <div class="marker-pin-visited" title="Pessebre #${number} - Visitat">
            <span class="marker-check-icon">✓</span>
            <span>${number}</span>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16]
      });
    } else {
      // NO HI HA ANAT: Vermell fort (#b81414) amb número clar i visible
      return L.divIcon({
        className: 'custom-poster-marker-notvisited',
        html: `
          <div class="marker-pin-notvisited" title="Pessebre #${number}">
            ${number}
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -16]
      });
    }
  }

  const markerMap = {};

  // GESTIÓ DE CAPES DE MAPA (OFICIAL VS SATÈL·LIT)
  let currentMapType = localStorage.getItem('pessebres_map_type') || 'streets';
  let streetLayer = null;
  let satelliteLayerGroup = null;

  if (currentMapType === 'satellite') {
    document.body.classList.add('map-mode-satellite');
  }

  function initMap() {
    // Inicialitzem el mapa
    map = L.map('map', {
      center: [41.9461, 2.0211],
      zoom: 14.5,
      zoomControl: true
    });

    // 1. Capa Oficial: Esri World Street Map
    streetLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Mapes &copy; <a href="https://www.esri.com/">Esri</a> | Ruta dels Pessebres 2026',
      maxZoom: 19,
      crossOrigin: true
    });

    // 2. Capa Satèl·lit d'alta resolució: Imatgeria aèria + Etiquetes de carrers i camins (Híbrid)
    const satImagery = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Imatges &copy; <a href="https://www.esri.com/">Esri</a>, Maxar, Earthstar Geographics',
      maxZoom: 19,
      crossOrigin: true
    });

    const satLabels = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      crossOrigin: true
    });

    satelliteLayerGroup = L.layerGroup([satImagery, satLabels]);

    // Apliquem la capa triada (o la guardada a localStorage)
    if (currentMapType === 'satellite') {
      satelliteLayerGroup.addTo(map);
      document.body.classList.add('map-mode-satellite');
    } else {
      streetLayer.addTo(map);
      document.body.classList.remove('map-mode-satellite');
    }

    markersGroup = L.layerGroup().addTo(map);

    setTimeout(() => {
      if (map) map.invalidateSize();
    }, 250);

    // Configurar commutador de capes (Oficial vs Satèl·lit)
    window.setMapLayer = function(type) {
      if (!map || !streetLayer || !satelliteLayerGroup) return;
      currentMapType = type;
      localStorage.setItem('pessebres_map_type', type);

      const btnStreets = document.getElementById('btn-layer-streets');
      const btnSatellite = document.getElementById('btn-layer-satellite');
      const btnBannerLayer = document.getElementById('btn-toggle-select-layer');

      if (type === 'satellite') {
        if (map.hasLayer(streetLayer)) map.removeLayer(streetLayer);
        if (!map.hasLayer(satelliteLayerGroup)) map.addLayer(satelliteLayerGroup);
        if (btnStreets) btnStreets.classList.remove('active');
        if (btnSatellite) btnSatellite.classList.add('active');
        if (btnBannerLayer) btnBannerLayer.textContent = '🗺️ Mapa';
        document.body.classList.add('map-mode-satellite');
        showToast('🛰️ Vista de Satèl·lit activada');
      } else {
        if (map.hasLayer(satelliteLayerGroup)) map.removeLayer(satelliteLayerGroup);
        if (!map.hasLayer(streetLayer)) map.addLayer(streetLayer);
        if (btnSatellite) btnSatellite.classList.remove('active');
        if (btnStreets) btnStreets.classList.add('active');
        if (btnBannerLayer) btnBannerLayer.textContent = '🛰️ Satèl·lit';
        document.body.classList.remove('map-mode-satellite');
        showToast('🗺️ Mapa Oficial activat');
      }
    };

    const btnLayerStreets = document.getElementById('btn-layer-streets');
    const btnLayerSatellite = document.getElementById('btn-layer-satellite');
    const btnBannerLayerInit = document.getElementById('btn-toggle-select-layer');

    if (currentMapType === 'satellite') {
      if (btnLayerStreets) btnLayerStreets.classList.remove('active');
      if (btnLayerSatellite) btnLayerSatellite.classList.add('active');
      if (btnBannerLayerInit) btnBannerLayerInit.textContent = '🗺️ Mapa';
    } else {
      if (btnLayerSatellite) btnLayerSatellite.classList.remove('active');
      if (btnLayerStreets) btnLayerStreets.classList.add('active');
      if (btnBannerLayerInit) btnBannerLayerInit.textContent = '🛰️ Satèl·lit';
    }

    if (btnLayerStreets) {
      btnLayerStreets.addEventListener('click', () => window.setMapLayer('streets'));
    }
    if (btnLayerSatellite) {
      btnLayerSatellite.addEventListener('click', () => window.setMapLayer('satellite'));
    }
    if (btnBannerLayerInit) {
      btnBannerLayerInit.addEventListener('click', () => {
        const nextLayer = document.body.classList.contains('map-mode-satellite') ? 'streets' : 'satellite';
        window.setMapLayer(nextLayer);
      });
    }

    // Event de clic al mapa
    map.on('click', (e) => {
      if (isSelectingMapLocation) {
        const { lat, lng } = e.latlng;
        if (mapSelectionTarget === 'edit') {
          document.getElementById('edit-lat').value = lat.toFixed(6);
          document.getElementById('edit-lng').value = lng.toFixed(6);
          const editPaste = document.getElementById('edit-coords-paste');
          if (editPaste) editPaste.value = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
          disableMapLocationSelection();
          showModal('modal-edit-pessebre');
          showToast('📍 Noves coordenades seleccionades al mapa!');
        } else {
          applyAddCoordinates(lat, lng, { updateInput: true, panMap: false });
          disableMapLocationSelection();
          showModal('modal-add-pessebre');
          showToast('📍 Ubicació seleccionada correctament!');
        }
      }
    });

    renderApprovedMarkers();
  }

  let openPopupPointId = null;
  let isRebuildingMarkers = false;

  // EFECTE NADALENC: Neu que cau de la bola de Nadal i balanceig festiu
  function triggerChristmasSnowEffect(targetEl) {
    if (!targetEl) return;
    const rect = targetEl.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;

    // 1. Balanceig / jiggle nadalenc a la bola clicada
    targetEl.classList.remove('bauble-swing');
    void targetEl.offsetWidth; // Forçar reflow per reiniciar animació
    targetEl.classList.add('bauble-swing');

    // 2. Anell d'espurnes daurat que s'expandeix des de la bola
    const ring = document.createElement('div');
    ring.className = 'bauble-sparkle-ring';
    ring.style.left = `${originX}px`;
    ring.style.top = `${originY}px`;
    document.body.appendChild(ring);
    setTimeout(() => { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 650);

    // 3. Flocs de neu i cristall que cauen suaument cap avall
    const flakes = ['❄', '❅', '✻', '❆', '✨', '•', '·', '❄', '✨'];
    const count = 22;

    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'xmas-snow-particle';
      const symbol = flakes[Math.floor(Math.random() * flakes.length)];
      p.textContent = symbol;

      const size = (symbol === '•' || symbol === '·')
        ? Math.floor(Math.random() * 8 + 10)
        : Math.floor(Math.random() * 12 + 13);
      const vx = (Math.random() - 0.5) * 80; // deriva horitzontal (-40px a +40px)
      const vy = Math.random() * 95 + 45;   // caiguda vertical (45px a 140px)
      const duration = (Math.random() * 0.6 + 0.85).toFixed(2);
      const delay = (Math.random() * 0.15).toFixed(2);
      const rot = Math.floor((Math.random() - 0.5) * 360);

      const isGold = symbol === '✨';
      const color = isGold ? '#fadb14' : (Math.random() > 0.3 ? '#ffffff' : '#e0f2fe');
      const shadow = isGold 
        ? '0 0 8px rgba(250, 219, 20, 0.9), 0 0 12px rgba(245, 106, 0, 0.6)'
        : '0 0 6px rgba(255, 255, 255, 0.95), 0 0 10px rgba(184, 20, 20, 0.5)';

      p.style.cssText = `
        left: ${originX}px;
        top: ${originY}px;
        font-size: ${size}px;
        color: ${color};
        text-shadow: ${shadow};
        --vx: ${vx}px;
        --vy: ${vy}px;
        --rot: ${rot}deg;
        animation: xmasSnowFall ${duration}s cubic-bezier(0.25, 0.46, 0.45, 0.94) ${delay}s forwards;
      `;

      document.body.appendChild(p);
      setTimeout(() => { if (p.parentNode) p.parentNode.removeChild(p); }, (parseFloat(duration) + parseFloat(delay) + 0.2) * 1000);
    }
  }

  // 2. RENDERITZAR MARCADORS NUMERATS I GESTIÓ D'ACCÉS (SENSE TANCAR EL POPUP)
  function renderApprovedMarkers(skipFitBounds = false) {
    const approvedPoints = window.db.getApprovedPoints();
    const currentUser = window.db.getCurrentUser();
    const bounds = [];

    const indexUl = document.getElementById('index-panel-ul');
    if (indexUl) indexUl.innerHTML = '';

    const currentApprovedIds = new Set(approvedPoints.map(p => p.id));

    // Netejar marcadors que ja no estan aprovats o eliminats
    Object.keys(markerMap).forEach(id => {
      if (!currentApprovedIds.has(id)) {
        if (markersGroup.hasLayer(markerMap[id])) {
          markersGroup.removeLayer(markerMap[id]);
        }
        delete markerMap[id];
      }
    });

    approvedPoints.forEach((point, idx) => {
      const number = idx + 1;
      const visitCount = window.db.getVisitCountForPoint(point.id);
      const isVisited = currentUser ? window.db.hasUserVisited(currentUser.id, point.id) : false;
      const userRating = currentUser ? window.db.getUserRatingForPoint(currentUser.id, point.id) : 0;
      const ratingStats = window.db.getPointRatingStats(point.id);

      bounds.push([point.latitude, point.longitude]);

      // Boles de Nadal (1 a 5) per valorar el pessebre (no influeix al rànquing)
      let ballsHtml = '';
      for (let b = 1; b <= 5; b++) {
        const isActive = currentUser ? (b <= userRating) : (b <= Math.round(ratingStats.average));
        const activeClass = isActive ? 'bauble-active' : 'bauble-inactive';
        const clickAttr = currentUser
          ? `onclick="handleRateClick('${point.id}', ${b}, event)"`
          : `onclick="window.openAuthModal()"`;
        ballsHtml += `
          <button type="button" class="bauble-btn ${activeClass}" ${clickAttr} title="${b} ${b === 1 ? 'bola de Nadal' : 'boles de Nadal'}" data-ball="${b}">
            <span class="bauble-cap"></span>
            <span class="bauble-globe"><span class="bauble-shine"></span></span>
          </button>
        `;
      }

      const ratingSummaryText = ratingStats.count > 0
        ? `<strong>${ratingStats.average}</strong> / 5 (${ratingStats.count} ${ratingStats.count === 1 ? 'vot' : 'vots'})`
        : ' Sigues el primer a valorar-lo!';

      const userRatingLabel = currentUser
        ? (userRating > 0 ? `La teva valoració: <strong>${userRating} / 5 🔴</strong>` : ' Toca les boles de Nadal per valorar (1-5):')
        : ' Identifica\'t per posar boles de Nadal:';

      const ratingSectionHtml = `
        <div class="pessebre-bauble-rating-box">
          <div class="bauble-rating-label">${userRatingLabel}</div>
          <div class="bauble-balls-row">${ballsHtml}</div>
          <div class="bauble-rating-avg">🔴 Mitjana: ${ratingSummaryText}</div>
        </div>
      `;

      // SI NO ESTÀ REGISTRAT: NOMÉS VEUEN EL PESSEBRE I EL NÚMERO, NO PODEN VALIDAR
      let actionButtonsHtml = '';
      if (!currentUser) {
        actionButtonsHtml = `
          <div class="pessebre-popup-lock-msg">
            <span>🔒 Identifica't per poder validar o valorar aquest pessebre</span>
            <button type="button" class="btn-popup-open-auth" onclick="window.openAuthModal()">
              👤 REGISTRA'T / ENTRAR
            </button>
          </div>
        `;
      } else {
        if (isVisited) {
          actionButtonsHtml = `
            <div style="display:flex; flex-direction:column; gap:6px;">
              <button class="btn-visit btn-visit-visited" style="pointer-events:none;">
                ✓ HI HAS ANAT
              </button>
              <button class="btn-visit btn-visit-unmark" onclick="handleVisitClick('${point.id}')">
                ✕ No hi he anat (Desmarcar)
              </button>
            </div>
          `;
        } else {
          actionButtonsHtml = `
            <button class="btn-visit btn-visit-not-visited" onclick="handleVisitClick('${point.id}')">
              🎄 HI HE ANAT
            </button>
          `;
        }
      }

      const isAdminUser = Boolean(currentUser && (currentUser.role === 'ADMIN' || (currentUser.username && currentUser.username.toLowerCase() === 'admin')));
      const canEditAuthors = Boolean(currentUser && window.db.canUserEditPointAuthors && window.db.canUserEditPointAuthors(currentUser, point));
      const hasPublicAuthor = Boolean(point.submitted_by && !['Organització', 'admin', 'Oficial', 'Anònim'].includes(point.submitted_by));

      let authorRowHtml = '';
      if (hasPublicAuthor || (canEditAuthors && !isAdminUser)) {
        const displayAuthor = hasPublicAuthor ? point.submitted_by : (point.submitted_by || 'Anònim');
        authorRowHtml = `
          <div class="pessebre-popup-author" style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
            <span>👤 Autor/s: <strong>${escapeHTML(displayAuthor)}</strong></span>
            ${canEditAuthors && !isAdminUser ? `
              <button type="button" class="btn-popup-edit-authors" onclick="openEditAuthorsModal('${point.id}')" style="background:#fdfbf7; border:1px solid #7a1a12; color:#7a1a12; font-size:0.7rem; font-weight:700; padding:2px 7px; border-radius:4px; cursor:pointer;">✏️ Editar autors</button>
            ` : ''}
          </div>
        `;
      }

      const hasCoords = Number.isFinite(Number(point.latitude)) && Number.isFinite(Number(point.longitude));
      const gmapsNavUrl = hasCoords
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(point.latitude)},${encodeURIComponent(point.longitude)}`
        : '';
      const gmapsButtonHtml = hasCoords
        ? `
          <a href="${gmapsNavUrl}" target="_blank" rel="noopener noreferrer" class="btn-popup-gmaps" title="Obrir ubicació a Google Maps">
            <span>📍</span>
            <span>Obrir a Google Maps</span>
            <span class="btn-popup-gmaps-arrow" aria-hidden="true">↗</span>
          </a>
        `
        : '';

      const popupContent = `
        <div class="pessebre-popup">
          <div class="pessebre-popup-header">
            <div class="pessebre-popup-badge-num">PESSEBRE #${number}</div>
            <h3 class="pessebre-popup-title">${escapeHTML(point.name)}</h3>
          </div>
          ${point.description ? `<p class="pessebre-popup-desc">"${escapeHTML(point.description)}"</p>` : ''}
          ${authorRowHtml}
          <div class="pessebre-popup-stats">
            👥 <span><strong>${visitCount}</strong> persones hi han anat</span>
          </div>
          ${gmapsButtonHtml}
          ${ratingSectionHtml}
          ${actionButtonsHtml}
          ${isAdminUser ? `
            <div class="pessebre-popup-admin-actions" style="margin-top:10px; padding-top:8px; border-top:1px dashed rgba(122,26,18,0.3); display:flex; gap:6px; justify-content:flex-end;">
              <button type="button" class="btn-popup-admin-edit" onclick="adminOpenEditModal('${point.id}')" style="background:#fdfbf7; border:1px solid #7a1a12; color:#7a1a12; font-size:0.75rem; font-weight:700; padding:4px 8px; border-radius:3px; cursor:pointer;">✏️ EDITAR</button>
              <button type="button" class="btn-popup-admin-delete" onclick="adminDeletePoint('${point.id}')" style="background:#fee; border:1px solid #c00; color:#c00; font-size:0.75rem; font-weight:700; padding:4px 8px; border-radius:3px; cursor:pointer;">🗑️ ELIMINAR</button>
            </div>
          ` : ''}
        </div>
      `;

      const markerIcon = createNumberedMarkerIcon(number, isVisited);
      let marker = markerMap[point.id];

      if (marker && markersGroup.hasLayer(marker)) {
        // Marcador ja existent al mapa: actualitzem icona i contingut SENSE tancar el popup
        marker.setIcon(markerIcon);
        marker.setPopupContent(popupContent);
      } else {
        // Marcador nou
        marker = L.marker([point.latitude, point.longitude], { icon: markerIcon });
        markerMap[point.id] = marker;
        marker.bindPopup(popupContent);
        marker.on('popupopen', () => { openPopupPointId = point.id; });
        marker.on('popupclose', () => {
          if (!isRebuildingMarkers && openPopupPointId === point.id) {
            openPopupPointId = null;
          }
        });
        markersGroup.addLayer(marker);
      }

      if (indexUl) {
        const li = document.createElement('li');
        li.className = 'index-item';
        if (isVisited) li.classList.add('index-item-visited');
        li.innerHTML = `
          <span class="index-item-num">${number}.</span>
          <span class="index-item-name">${escapeHTML(point.name)}</span>
          ${isVisited ? '<span class="index-item-check" title="Visitat">✓</span>' : ''}
        `;
        li.addEventListener('click', () => {
          map.flyTo([point.latitude, point.longitude], 16, { duration: 1 });
          marker.openPopup();
          if (window.innerWidth <= 768) {
            collapseIndexPanel();
          }
        });
        indexUl.appendChild(li);
      }
    });

    const indexCountEl = document.getElementById('index-count');
    if (indexCountEl) indexCountEl.textContent = approvedPoints.length;

    if (approvedPoints.length === 0 && indexUl) {
      indexUl.innerHTML = '<li class="index-panel-empty"></li>';
      indexUl.firstChild.textContent = 'Cap pessebre aprovat encara';
    }

    layoutIndexColumns();

    if (!skipFitBounds && bounds.length > 0) {
      const isMobile = window.innerWidth <= 768;
      if (isMobile) {
        map.fitBounds(bounds, {
          paddingTopLeft: [15, 92],
          paddingBottomRight: [15, 75],
          maxZoom: 16
        });
      } else {
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
      }
    }

    if (openPopupPointId && markerMap[openPopupPointId]) {
      if (!markerMap[openPopupPointId].isPopupOpen()) {
        markerMap[openPopupPointId].openPopup();
      }
    }

    updateTopStats();
  }

  // 3. ACCIÓ "HI HE ANAT" I VALORACIÓ AMB BOLES DE NADAL (SENSE TANCAR LA PESTANYA)
  window.handleVisitClick = async function(pointId) {
    const currentUser = window.db.getCurrentUser();
    
    if (!currentUser) {
      showToast('⚠️ Has d\'iniciar sessió o registrar-te per marcar un pessebre!');
      window.openAuthModal();
      return;
    }

    try {
      openPopupPointId = pointId;
      const result = await window.db.toggleVisit(currentUser.id, pointId);
      renderApprovedMarkers(true);
      updateTopStats();
      renderRankingTable();
      renderUserProfile();
      
      if (result.visited) {
        showToast('🎉 Has marcat aquest pessebre com a visitat!');
      } else {
        showToast('❌ Has desmarcat aquest pessebre.');
      }
    } catch (err) {
      showToast('⚠️ ' + err.message);
    }
  };

  window.handleRateClick = async function(pointId, rating, event) {
    if (event) {
      if (typeof event.stopPropagation === 'function') event.stopPropagation();
      if (typeof event.preventDefault === 'function') event.preventDefault();
    }
    const currentUser = window.db.getCurrentUser();
    if (!currentUser) {
      showToast('⚠️ Identifica\'t o registra\'t per valorar amb les boles de Nadal!');
      window.openAuthModal();
      return;
    }

    const clickedBtn = event && event.currentTarget ? event.currentTarget : null;
    if (clickedBtn) {
      // 1. Efecte de caiguda de neu nadalenca i balanceig de la bola
      triggerChristmasSnowEffect(clickedBtn);

      // 2. Actualització visual immediata dins del popup obert (sense tancar la pestanya)
      const ballsRow = clickedBtn.closest('.bauble-balls-row');
      if (ballsRow) {
        const btns = ballsRow.querySelectorAll('.bauble-btn');
        btns.forEach((btn, idx) => {
          const ballNum = idx + 1;
          if (ballNum <= rating) {
            btn.classList.add('bauble-active');
            btn.classList.remove('bauble-inactive');
          } else {
            btn.classList.remove('bauble-active');
            btn.classList.add('bauble-inactive');
          }
        });
      }
      const ratingBox = clickedBtn.closest('.pessebre-bauble-rating-box');
      if (ratingBox) {
        const labelEl = ratingBox.querySelector('.bauble-rating-label');
        if (labelEl) {
          labelEl.innerHTML = `La teva valoració: <strong>${rating} / 5 🔴</strong>`;
        }
      }
    }

    try {
      openPopupPointId = pointId;
      await window.db.ratePoint(currentUser.id, pointId, rating);
      renderApprovedMarkers(true);
      updateTopStats();
      renderRankingTable();
      renderUserProfile();
      showToast(`🔴 Has valorat aquest pessebre amb ${rating} ${rating === 1 ? 'bola' : 'boles'} de Nadal!`);
    } catch (err) {
      showToast('⚠️ ' + err.message);
    }
  };

  // 4. ACTUALITZACIÓ D'ESTADÍSTIQUES SUPERIORS I ESTAT DE REGISTRE DE PESSEBRES
  function syncPessebreRegistrationStatusUI() {
    const isClosed = Boolean(window.db.isPessebreRegistrationClosed && window.db.isPessebreRegistrationClosed());
    document.body.classList.toggle('pessebre-registration-closed', isClosed);

    const addBtn = document.getElementById('btn-open-add-pessebre');
    if (addBtn) {
      addBtn.style.display = isClosed ? 'none' : 'flex';
    }

    const ctrlBox = document.getElementById('admin-registration-control');
    const titleEl = document.getElementById('admin-reg-status-title');
    const descEl = document.getElementById('admin-reg-status-desc');
    const toggleBtn = document.getElementById('btn-toggle-pessebre-registration');

    if (ctrlBox && titleEl && descEl && toggleBtn) {
      if (isClosed) {
        ctrlBox.style.background = '#fef2f2';
        ctrlBox.style.borderColor = '#e08b8b';
        titleEl.innerHTML = '🔴 Registre de nous pessebres: <span style="color:#a31c1c;">DESACTIVAT</span>';
        descEl.textContent = 'S\'ha tancat l\'opció pública de registrar més pessebres (el botó "+ AFEGEIX UN PESSEBRE" està ocult).';
        toggleBtn.style.background = '#2a9d8f';
        toggleBtn.textContent = '🔓 Activar registre';
      } else {
        ctrlBox.style.background = '#fdf8ef';
        ctrlBox.style.borderColor = '#d4af37';
        titleEl.innerHTML = '🟢 Registre de nous pessebres: <span style="color:#0d4726;">ACTIVAT</span>';
        descEl.textContent = 'Els participants poden registrar nous pessebres des del botó del mapa.';
        toggleBtn.style.background = '#a31c1c';
        toggleBtn.textContent = '🔒 Desactivar registre';
      }
    }
  }

  function updateTopStats() {
    const stats = window.db.getStats();
    document.getElementById('stat-points').textContent = stats.approvedCount;
    document.getElementById('stat-users').textContent = stats.usersCount;

    // Actualitzem insígnia d'admin amb pendents
    const pendingCount = window.db.getPendingPoints().length;
    const badge = document.getElementById('admin-pending-badge');
    if (badge) {
      if (pendingCount > 0) {
        badge.textContent = pendingCount;
        badge.style.display = 'inline-block';
      } else {
        badge.style.display = 'none';
      }
    }

    syncPessebreRegistrationStatusUI();
  }

  // 5. GESTIÓ DE MODALS
  function showModal(modalId) {
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('active'));
    const target = document.getElementById(modalId);
    if (target) {
      target.classList.add('active');
    }
  }

  function hideAllModals() {
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('active'));
  }

  document.querySelectorAll('.btn-close-modal').forEach(btn => {
    btn.addEventListener('click', hideAllModals);
  });

  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) hideAllModals();
    });
  });

  // 6. SELECCIÓ DE COORDENADES AL MAPA, GOOGLE MAPS I GPS
  const btnSelectMapLoc = document.getElementById('btn-select-map-location');
  const btnUseMyGps = document.getElementById('btn-use-my-gps');
  const btnOpenGmapsPicker = document.getElementById('btn-open-gmaps-picker');
  const btnCancelMapSelect = document.getElementById('btn-cancel-map-select');
  const mapSelectionBanner = document.getElementById('map-selection-banner');
  const addCoordsInput = document.getElementById('add-coords-display');
  const addCoordsStatus = document.getElementById('add-coords-status');
  const defaultCoordsHelperHTML = '💡 A Google Maps: mantén premut sobre el punt, copia les coordenades i enganxa-les aquí dalt.';

  function parseDmsPart(deg, min, sec, dir) {
    const val = parseFloat(deg) + (parseFloat(min) / 60) + (parseFloat(sec) / 3600);
    const upper = String(dir || '').toUpperCase();
    return (upper === 'S' || upper === 'W' || upper === 'O') ? -val : val;
  }

  function isValidLatLng(lat, lng) {
    return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
  }

  function parseCoordinatesInput(rawText) {
    const text = (rawText || '').trim();
    if (!text) return null;

    // Enllaços curts de Google Maps (no exposen lat/lng al client per CORS)
    if (/(?:maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs)/i.test(text)) {
      return { error: 'short_link' };
    }

    let decoded = text;
    try { decoded = decodeURIComponent(text); } catch (e) {}

    // 1. Pin exacte d'un enllaç llarg de Google Maps (!3dLAT!4dLNG)
    const bangMatch = decoded.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
    if (bangMatch) {
      const lat = parseFloat(bangMatch[1]);
      const lng = parseFloat(bangMatch[2]);
      if (isValidLatLng(lat, lng)) return { lat, lng };
    }

    // 2. Paràmetres de consulta d'enllaços de Google Maps (?q=, ll=, query=, center=, destination=)
    const queryMatch = decoded.match(/[?&](?:q|ll|query|center|destination|sll)=(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/i);
    if (queryMatch) {
      const lat = parseFloat(queryMatch[1]);
      const lng = parseFloat(queryMatch[2]);
      if (isValidLatLng(lat, lng)) return { lat, lng };
    }

    // 3. Coordenades de vista d'enllaç de Google Maps (@LAT,LNG)
    const atMatch = decoded.match(/@(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
    if (atMatch) {
      const lat = parseFloat(atMatch[1]);
      const lng = parseFloat(atMatch[2]);
      if (isValidLatLng(lat, lng)) return { lat, lng };
    }

    // 4. URI geo:LAT,LNG
    const geoMatch = decoded.match(/geo:(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/i);
    if (geoMatch) {
      const lat = parseFloat(geoMatch[1]);
      const lng = parseFloat(geoMatch[2]);
      if (isValidLatLng(lat, lng)) return { lat, lng };
    }

    // 5. Coordenades en format graus/minuts/segons (DMS) de Google Maps: 41°56'46.0"N 2°01'16.1"E
    const dmsMatch = decoded.match(/(\d{1,2})\s*[°º]\s*(\d{1,2})\s*['′]\s*(\d{1,2}(?:[.,]\d+)?)\s*(?:"|″|'')?\s*([NS])[\s,;]+(\d{1,3})\s*[°º]\s*(\d{1,2})\s*['′]\s*(\d{1,2}(?:[.,]\d+)?)\s*(?:"|″|'')?\s*([EWO])/i);
    if (dmsMatch) {
      const lat = parseDmsPart(dmsMatch[1], dmsMatch[2], dmsMatch[3].replace(',', '.'), dmsMatch[4]);
      const lng = parseDmsPart(dmsMatch[5], dmsMatch[6], dmsMatch[7].replace(',', '.'), dmsMatch[8]);
      if (isValidLatLng(lat, lng)) return { lat, lng };
    }

    // 6. Parell decimal directe: "41.94612, 2.02115" o "41.94612 2.02115"
    const decMatch = decoded.match(/^\s*\(?(-?\d{1,2}\.\d+)\s*[,;\s]+\s*(-?\d{1,3}\.\d+)\)?\s*$/);
    if (decMatch) {
      const lat = parseFloat(decMatch[1]);
      const lng = parseFloat(decMatch[2]);
      if (isValidLatLng(lat, lng)) return { lat, lng };
    }

    return null;
  }

  function updateCoordsStatusUI(state, lat = null, lng = null) {
    if (!addCoordsStatus) return;
    addCoordsStatus.classList.remove('is-valid', 'is-warning');
    if (state === 'valid' && lat !== null && lng !== null) {
      const latFixed = Number(lat).toFixed(6);
      const lngFixed = Number(lng).toFixed(6);
      const gmapsUrl = `https://www.google.com/maps?q=${latFixed},${lngFixed}`;
      addCoordsStatus.classList.add('is-valid');
      addCoordsStatus.innerHTML = `✓ Ubicació llesta (${latFixed}, ${lngFixed}). <a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer" class="coords-verify-link">Comprovar a Google Maps ↗</a>`;
    } else if (state === 'short_link') {
      addCoordsStatus.classList.add('is-warning');
      addCoordsStatus.innerHTML = '⚠️ Els enllaços curts (maps.app.goo.gl) no inclouen les coordenades. A Google Maps, mantén premut el punt, toca les coordenades (ex. <strong>41.9461, 2.0211</strong>) per copiar-les i enganxa-les aquí.';
    } else if (state === 'invalid') {
      addCoordsStatus.classList.add('is-warning');
      addCoordsStatus.innerHTML = '⚠️ Format no reconegut. Enganxa unes coordenades (ex. <strong>41.9461, 2.0211</strong>), un enllaç llarg de Google Maps o prem «Triar al mapa».';
    } else {
      addCoordsStatus.innerHTML = defaultCoordsHelperHTML;
    }
  }

  function applyAddCoordinates(lat, lng, options = {}) {
    const { updateInput = true, panMap = true } = options;
    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (!isValidLatLng(latNum, lngNum)) return;

    const latStr = latNum.toFixed(6);
    const lngStr = lngNum.toFixed(6);
    document.getElementById('add-lat').value = latStr;
    document.getElementById('add-lng').value = lngStr;
    if (updateInput && addCoordsInput) {
      addCoordsInput.value = `${latStr}, ${lngStr}`;
    }

    if (tempLocationMarker) {
      map.removeLayer(tempLocationMarker);
    }

    tempLocationMarker = L.marker([latNum, lngNum], {
      draggable: true,
      icon: L.divIcon({
        className: 'temp-marker',
        html: `<div style="background:#b81414; border:2px solid white; width:24px; height:24px; border-radius:50%; box-shadow:0 0 10px red;"></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      })
    }).addTo(map);

    tempLocationMarker.on('dragend', () => {
      const pos = tempLocationMarker.getLatLng();
      document.getElementById('add-lat').value = pos.lat.toFixed(6);
      document.getElementById('add-lng').value = pos.lng.toFixed(6);
      if (addCoordsInput) addCoordsInput.value = `${pos.lat.toFixed(6)}, ${pos.lng.toFixed(6)}`;
      updateCoordsStatusUI('valid', pos.lat, pos.lng);
    });

    if (panMap && map) {
      map.setView([latNum, lngNum], Math.max(map.getZoom(), 16));
    }

    updateCoordsStatusUI('valid', latNum, lngNum);
  }

  function handleAddCoordsTextChange(shouldFormatInput = false) {
    if (!addCoordsInput) return;
    const raw = addCoordsInput.value.trim();
    if (!raw) {
      document.getElementById('add-lat').value = '';
      document.getElementById('add-lng').value = '';
      updateCoordsStatusUI('default');
      return;
    }

    const parsed = parseCoordinatesInput(raw);
    if (parsed && parsed.error === 'short_link') {
      document.getElementById('add-lat').value = '';
      document.getElementById('add-lng').value = '';
      updateCoordsStatusUI('short_link');
      return;
    }

    if (parsed && isValidLatLng(parsed.lat, parsed.lng)) {
      applyAddCoordinates(parsed.lat, parsed.lng, { updateInput: shouldFormatInput, panMap: true });
      if (shouldFormatInput) {
        showToast('📍 Coordenades reconegudes correctament!');
      }
      return;
    }

    document.getElementById('add-lat').value = '';
    document.getElementById('add-lng').value = '';
    updateCoordsStatusUI('invalid');
  }

  if (addCoordsInput) {
    addCoordsInput.addEventListener('input', () => handleAddCoordsTextChange(false));
    addCoordsInput.addEventListener('change', () => handleAddCoordsTextChange(true));
    addCoordsInput.addEventListener('paste', () => {
      setTimeout(() => handleAddCoordsTextChange(true), 20);
    });
  }

  btnSelectMapLoc.addEventListener('click', () => {
    mapSelectionTarget = 'add';
    hideAllModals();
    enableMapLocationSelection();
  });

  if (btnUseMyGps) {
    btnUseMyGps.addEventListener('click', () => {
      if (!navigator.geolocation) {
        showToast('⚠️ El teu navegador no admet geolocalització GPS.');
        return;
      }
      const prevText = btnUseMyGps.innerHTML;
      btnUseMyGps.disabled = true;
      btnUseMyGps.innerHTML = '📡 Buscant GPS...';

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          btnUseMyGps.disabled = false;
          btnUseMyGps.innerHTML = prevText;
          const { latitude, longitude, accuracy } = pos.coords;
          applyAddCoordinates(latitude, longitude, { updateInput: true, panMap: true });
          const accText = Number.isFinite(accuracy) ? ` (±${Math.round(accuracy)} m)` : '';
          showToast(`📡 Ubicació GPS obtinguda${accText}!`);
        },
        (err) => {
          btnUseMyGps.disabled = false;
          btnUseMyGps.innerHTML = prevText;
          if (err.code === 1) {
            showToast('⚠️ Has denegat el permís d\'ubicació GPS.');
          } else {
            showToast('⚠️ No s\'ha pogut obtenir la ubicació GPS. Prova amb Google Maps o el mapa.');
          }
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
      );
    });
  }

  if (btnOpenGmapsPicker) {
    btnOpenGmapsPicker.addEventListener('click', () => {
      const lat = document.getElementById('add-lat').value;
      const lng = document.getElementById('add-lng').value;
      const url = (lat && lng)
        ? `https://www.google.com/maps?q=${encodeURIComponent(lat)},${encodeURIComponent(lng)}`
        : 'https://www.google.com/maps/@41.9461,2.0211,15z';
      window.open(url, '_blank', 'noopener,noreferrer');
    });
  }

  btnCancelMapSelect.addEventListener('click', () => {
    const target = mapSelectionTarget;
    disableMapLocationSelection();
    showModal(target === 'edit' ? 'modal-edit-pessebre' : 'modal-add-pessebre');
  });

  function enableMapLocationSelection() {
    isSelectingMapLocation = true;
    mapSelectionBanner.style.display = 'flex';
    map.getContainer().style.cursor = 'crosshair';
  }

  function disableMapLocationSelection() {
    isSelectingMapLocation = false;
    mapSelectionBanner.style.display = 'none';
    map.getContainer().style.cursor = '';
  }

  // 7. ENVIAMENT DEL FORMULARI "AFEGEIX UN PESSEBRE"
  const formAddPessebre = document.getElementById('form-add-pessebre');
  const btnOpenAddPessebre = document.getElementById('btn-open-add-pessebre');
  const addProposerInput = document.getElementById('add-proposer');

  if (addProposerInput) {
    addProposerInput.readOnly = false;
    addProposerInput.removeAttribute('readonly');
    addProposerInput.addEventListener('input', () => {
      delete addProposerInput.dataset.prefilledFor;
    });
  }

  function openAddPessebreModalForUser(allowAdminWhenClosed = false) {
    const currentUser = window.db.getCurrentUser();
    if (!currentUser) {
      showToast("⚠️ Cal que t'identifiquis o et registris per proposar un nou pessebre!");
      window.openAuthModal();
      return;
    }
    const isAdmin = currentUser.role === 'ADMIN' || (currentUser.username && currentUser.username.toLowerCase() === 'admin');
    if (window.db.isPessebreRegistrationClosed && window.db.isPessebreRegistrationClosed() && !(allowAdminWhenClosed && isAdmin)) {
      showToast('🔒 El registre de nous pessebres ja està tancat.');
      return;
    }
    const propInput = document.getElementById('add-proposer');
    if (propInput) {
      propInput.readOnly = false;
      propInput.removeAttribute('readonly');
      const isFreshOrSamePrefill = !propInput.value.trim() ||
        (propInput.dataset.prefilledFor && propInput.dataset.prefilledFor !== currentUser.username);
      if (isFreshOrSamePrefill) {
        propInput.value = isAdmin ? '' : currentUser.username;
        propInput.dataset.prefilledFor = currentUser.username;
      }
    }
    showModal('modal-add-pessebre');
  }

  btnOpenAddPessebre.addEventListener('click', () => {
    openAddPessebreModalForUser(false);
  });

  formAddPessebre.addEventListener('submit', (e) => {
    e.preventDefault();

    const currentUser = window.db.getCurrentUser();
    const isAdmin = Boolean(currentUser && (currentUser.role === 'ADMIN' || (currentUser.username && currentUser.username.toLowerCase() === 'admin')));
    if (window.db.isPessebreRegistrationClosed && window.db.isPessebreRegistrationClosed() && !isAdmin) {
      showToast('🔒 El registre de nous pessebres ja està tancat.');
      hideAllModals();
      return;
    }

    const name = document.getElementById('add-name').value;
    const municipality = document.getElementById('add-municipality').value;
    let lat = document.getElementById('add-lat').value;
    let lng = document.getElementById('add-lng').value;
    const description = document.getElementById('add-description').value;
    const proposer = document.getElementById('add-proposer').value;

    if ((!lat || !lng) && addCoordsInput && addCoordsInput.value.trim()) {
      const parsed = parseCoordinatesInput(addCoordsInput.value.trim());
      if (parsed && isValidLatLng(parsed.lat, parsed.lng)) {
        lat = parsed.lat.toFixed(6);
        lng = parsed.lng.toFixed(6);
      }
    }

    if (!lat || !lng) {
      showToast('⚠️ Cal indicar unes coordenades vàlides (triar al mapa, GPS o enganxar de Google Maps).');
      return;
    }

    window.db.addPoint({
      name,
      municipality,
      latitude: lat,
      longitude: lng,
      description,
      submitted_by: proposer
    });

    formAddPessebre.reset();
    if (addProposerInput) delete addProposerInput.dataset.prefilledFor;
    document.getElementById('add-coords-display').value = '';
    document.getElementById('add-lat').value = '';
    document.getElementById('add-lng').value = '';
    updateCoordsStatusUI('default');

    if (tempLocationMarker) {
      map.removeLayer(tempLocationMarker);
      tempLocationMarker = null;
    }

    hideAllModals();
    showToast('✨ Gràcies! El teu pessebre serà revisat abans d\'aparèixer al mapa.');
    updateTopStats();
    renderAdminPanel();
  });

  // 8. PASSEIG DE LA FAMA (100% RUTA COMPLETADA AMB DATA), EN CURS (ACTUAL) I MAPA DE CALOR "D'ON VENIM"
  let currentRankingType = 'completed'; // Per defecte s'obre el Passeig de la Fama ('completed'), 'visited' (En curs) o 'origins'
  const btnOpenRanking = document.getElementById('btn-open-ranking');
  const btnOpenHeatmap = document.getElementById('btn-open-heatmap');
  const rankingTabVisited = document.getElementById('ranking-tab-visited');
  const rankingTabCompleted = document.getElementById('ranking-tab-completed');
  const rankingTabOrigins = document.getElementById('ranking-tab-origins');
  const rankingViewUsers = document.getElementById('ranking-view-users');
  const rankingViewOrigins = document.getElementById('ranking-view-origins');

  // Mapa de Calor de Poblacions (Leaflet + Canvas Tèrmic)
  let originsMap = null;
  let originsMarkersLayer = null;
  let originsHeatCanvas = null;
  const originsMarkerByKey = {};

  function formatCompletionDate(isoStr) {
    if (!isoStr) return '-';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return '-';
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }

  function switchRankingTab(type) {
    currentRankingType = type;
    if (rankingTabVisited) rankingTabVisited.classList.toggle('active', type === 'visited');
    if (rankingTabCompleted) rankingTabCompleted.classList.toggle('active', type === 'completed');
    if (rankingTabOrigins) rankingTabOrigins.classList.toggle('active', type === 'origins');

    const fameBannerEl = document.getElementById('fame-header-banner');
    const fameTitleEl = fameBannerEl ? fameBannerEl.querySelector('.fame-hall-title') : null;
    const fameStarsEl = fameBannerEl ? fameBannerEl.querySelector('.fame-hall-stars') : null;
    const descEl = document.getElementById('ranking-desc');
    const headerPosEl = document.getElementById('ranking-header-pos');
    const headerStatEl = document.getElementById('ranking-header-stat');
    const modalTitleEl = document.getElementById('modal-ranking-title');

    if (type === 'origins') {
      if (rankingViewUsers) rankingViewUsers.style.display = 'none';
      if (rankingViewOrigins) rankingViewOrigins.style.display = 'block';
      if (fameBannerEl) fameBannerEl.style.display = 'none';
      if (modalTitleEl) modalTitleEl.innerHTML = "<span>🔥</span> D'on Venim · Mapa de Calor";
      renderOriginsHeatmapAndTable();
    } else {
      if (rankingViewUsers) rankingViewUsers.style.display = 'block';
      if (rankingViewOrigins) rankingViewOrigins.style.display = 'none';
      if (fameBannerEl) fameBannerEl.style.display = 'block';

      if (type === 'completed') {
        const completedCount = window.db.getCompletedRouteUsers().length;
        const totalPts = window.db.getApprovedPoints().length;
        if (fameBannerEl) fameBannerEl.classList.remove('is-inprogress-mode');
        if (fameStarsEl) fameStarsEl.textContent = '⭐ 🌟 ⭐';
        if (fameTitleEl) fameTitleEl.textContent = 'PASSEIG DE LA FAMA · RUTA COMPLETADA';
        if (modalTitleEl) modalTitleEl.innerHTML = "<span>🌟</span> Passeig de la Fama";
        if (descEl) {
          descEl.textContent = totalPts > 0
            ? `El rànquing definitiu: ${completedCount} ${completedCount === 1 ? 'participant ja té' : 'participants ja tenen'} la seva estrella per haver validat tots els ${totalPts} pessebres, ordenats per la data en què han acabat la ruta.`
            : "El rànquing definitiu dels participants que han validat tots els pessebres de la ruta i la data en què l'han completada.";
        }
        if (headerPosEl) headerPosEl.textContent = 'Estrella';
        if (headerStatEl) headerStatEl.textContent = 'Data de Finalització';
      } else {
        const totalPts = window.db.getApprovedPoints().length;
        if (fameBannerEl) fameBannerEl.classList.add('is-inprogress-mode');
        if (fameStarsEl) fameStarsEl.textContent = '🚶 🎄 🚶';
        if (fameTitleEl) fameTitleEl.textContent = 'EN CURS · COM ESTÀ ACTUALMENT LA GENT';
        if (modalTitleEl) modalTitleEl.innerHTML = "<span>🚶</span> En Curs · Progrés Actual";
        if (descEl) {
          descEl.textContent = totalPts > 0
            ? `Seguiment en viu mentre s'està fent la ruta (${totalPts} pessebres en total). Quan un participant els valida tots, passa al Passeig de la Fama!`
            : "Seguiment en viu de quants pessebres porta validats actualment cada participant mentre fa la ruta.";
        }
        if (headerPosEl) headerPosEl.textContent = '#';
        if (headerStatEl) headerStatEl.textContent = 'Progrés Actual';
      }
      renderRankingTable();
    }
  }

  if (btnOpenRanking) {
    btnOpenRanking.addEventListener('click', () => {
      switchRankingTab('completed');
      showModal('modal-ranking');
    });
  }

  if (btnOpenHeatmap) {
    btnOpenHeatmap.addEventListener('click', () => {
      showModal('modal-ranking');
      switchRankingTab('origins');
    });
  }

  if (rankingTabVisited) {
    rankingTabVisited.addEventListener('click', () => switchRankingTab('visited'));
  }

  if (rankingTabCompleted) {
    rankingTabCompleted.addEventListener('click', () => switchRankingTab('completed'));
  }

  if (rankingTabOrigins) {
    rankingTabOrigins.addEventListener('click', () => switchRankingTab('origins'));
  }

  function renderRankingTable() {
    const tbody = document.getElementById('ranking-tbody');
    if (!tbody) return;
    const currentUser = window.db.getCurrentUser();
    const isCompletedTab = currentRankingType === 'completed';
    const totalApproved = window.db.getApprovedPoints().length;
    const leaderboard = isCompletedTab
      ? window.db.getCompletedRouteUsers()
      : window.db.getLeaderboard();

    tbody.innerHTML = '';

    if (leaderboard.length === 0) {
      const emptyMsg = isCompletedTab
        ? 'Encara cap participant ha arribat al Passeig de la Fama (100% dels pessebres). Valida tots els pessebres per inaugurar-lo! 🌟'
        : 'Encara no hi ha participants en curs. Sigues el primer a començar la ruta!';
      tbody.innerHTML = `<tr><td colspan="3" style="text-align:center; color:var(--text-muted); padding:22px 14px;">${emptyMsg}</td></tr>`;
      return;
    }

    leaderboard.forEach(item => {
      const tr = document.createElement('tr');
      if (currentUser && item.id === currentUser.id) {
        tr.classList.add('current-user-row');
      }

      const muniTag = item.municipality
        ? `<span class="ranking-muni-chip">📍 ${escapeHTML(item.municipality)}</span>`
        : '';

      if (isCompletedTab) {
        let starBadge = `<span class="fame-star-badge">⭐ #${item.rank}</span>`;
        if (item.rank === 1) starBadge = `<span class="fame-star-badge" style="background:linear-gradient(135deg,#ffe066,#f5b700); border-color:#b8860b;">🥇 #1</span>`;
        else if (item.rank === 2) starBadge = `<span class="fame-star-badge" style="background:linear-gradient(135deg,#f3f4f6,#d1d5db); border-color:#9ca3af;">🥈 #2</span>`;
        else if (item.rank === 3) starBadge = `<span class="fame-star-badge" style="background:linear-gradient(135deg,#fbd38d,#dd6b20); border-color:#c05621; color:#fff;">🥉 #3</span>`;

        const dateStr = formatCompletionDate(item.completedAt);
        tr.innerHTML = `
          <td style="width: 82px;">${starBadge}</td>
          <td>
            <div class="ranking-user-cell">
              <span class="ranking-user-main">
                <strong>${escapeHTML(item.username)}</strong>
                <span class="completed-100-pill">🌟 ${item.visitsCount}/${item.totalRequired}</span>
                ${currentUser && item.id === currentUser.id ? '<span style="font-size:0.78rem; color:var(--text-muted); font-weight:700; margin-left:3px;">(Tu)</span>' : ''}
              </span>
              ${muniTag}
            </div>
          </td>
          <td>
            <span class="completed-date-badge">📅 ${dateStr}</span>
          </td>
        `;
      } else {
        const pct = totalApproved > 0 ? Math.min(100, Math.round((item.visitsCount / totalApproved) * 100)) : 0;
        const isDone = totalApproved > 0 && item.visitsCount >= totalApproved;
        const statusChip = isDone
          ? `<span class="completed-100-pill" title="Ja és al Passeig de la Fama">🌟 Passeig de la Fama</span>`
          : `<span style="font-size:0.73rem; color:#7a6555; font-weight:700;">🚶 En ruta (${pct}%)</span>`;

        tr.innerHTML = `
          <td style="width: 52px; font-weight:800; color:#7a6555;">#${item.rank}</td>
          <td>
            <div class="ranking-user-cell">
              <span class="ranking-user-main">
                <strong>${escapeHTML(item.username)}</strong>
                ${statusChip}
                ${currentUser && item.id === currentUser.id ? '<span style="font-size:0.78rem; color:var(--text-muted); font-weight:700; margin-left:3px;">(Tu)</span>' : ''}
              </span>
              ${muniTag}
              ${totalApproved > 0 ? `
                <div class="inprogress-bar-wrap">
                  <div class="inprogress-bar-fill ${isDone ? 'is-done' : ''}" style="width:${pct}%;"></div>
                </div>
              ` : ''}
            </div>
          </td>
          <td style="font-weight: 800; color: ${isDone ? '#14532d' : 'var(--accent-red)'}; white-space:nowrap;">
            ${totalApproved > 0 ? `${item.visitsCount} / ${totalApproved}` : item.visitsCount}
          </td>
        `;
      }
      tbody.appendChild(tr);
    });
  }

  // --- MAPA DE CALOR INTERACTIU I TAULA DE POBLACIONS ("D'ON VENIM") ---
  function ensureOriginsHeatmapMap() {
    const mapContainer = document.getElementById('origins-heatmap-map');
    if (!mapContainer) return null;

    if (!originsMap) {
      originsMap = L.map('origins-heatmap-map', {
        center: [41.88, 1.98],
        zoom: 9,
        zoomControl: true
      });

      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Mapes &copy; Esri | Mapa de Calor Pessebres 2026',
        maxZoom: 16
      }).addTo(originsMap);

      // Creem un canvas superposat al pane d'overlay per pintar l'efecte tèrmic de calor
      const overlayPane = originsMap.getPanes().overlayPane;
      originsHeatCanvas = document.createElement('canvas');
      originsHeatCanvas.className = 'leaflet-zoom-animated origins-thermal-canvas';
      originsHeatCanvas.style.pointerEvents = 'none';
      originsHeatCanvas.style.position = 'absolute';
      originsHeatCanvas.style.top = '0';
      originsHeatCanvas.style.left = '0';
      originsHeatCanvas.style.zIndex = '250';
      overlayPane.appendChild(originsHeatCanvas);

      originsMarkersLayer = L.layerGroup().addTo(originsMap);

      originsMap.on('moveend zoomend resize', () => {
        drawOriginsThermalOverlay();
      });
    }

    return originsMap;
  }

  function drawOriginsThermalOverlay() {
    if (!originsMap || !originsHeatCanvas) return;
    const size = originsMap.getSize();
    if (size.x <= 0 || size.y <= 0) return;

    const topLeft = originsMap.containerPointToLayerPoint([0, 0]);
    L.DomUtil.setPosition(originsHeatCanvas, topLeft);
    originsHeatCanvas.width = size.x;
    originsHeatCanvas.height = size.y;

    const ctx = originsHeatCanvas.getContext('2d');
    ctx.clearRect(0, 0, size.x, size.y);

    const muniStats = window.db.getMunicipalityStats();
    if (muniStats.length === 0) return;

    const maxUsers = Math.max(...muniStats.map(m => m.usersCount), 1);
    const zoom = originsMap.getZoom();
    const baseRadius = Math.max(28, Math.min(72, (zoom - 5) * 11));

    muniStats.forEach(item => {
      if (!item.lat || !item.lng) return;
      const pt = originsMap.latLngToContainerPoint([item.lat, item.lng]);
      if (pt.x < -120 || pt.y < -120 || pt.x > size.x + 120 || pt.y > size.y + 120) return;

      const intensity = Math.max(0.28, Math.min(1, item.usersCount / maxUsers));
      const r = baseRadius * (0.75 + intensity * 0.65);

      const grad = ctx.createRadialGradient(pt.x, pt.y, r * 0.08, pt.x, pt.y, r);
      if (intensity >= 0.75) {
        grad.addColorStop(0, 'rgba(220, 20, 20, 0.82)');
        grad.addColorStop(0.35, 'rgba(255, 110, 0, 0.62)');
        grad.addColorStop(0.68, 'rgba(255, 215, 0, 0.32)');
        grad.addColorStop(1, 'rgba(42, 157, 143, 0)');
      } else if (intensity >= 0.45) {
        grad.addColorStop(0, 'rgba(255, 95, 0, 0.74)');
        grad.addColorStop(0.42, 'rgba(255, 200, 0, 0.48)');
        grad.addColorStop(0.75, 'rgba(42, 157, 143, 0.22)');
        grad.addColorStop(1, 'rgba(42, 157, 143, 0)');
      } else {
        grad.addColorStop(0, 'rgba(255, 180, 0, 0.65)');
        grad.addColorStop(0.48, 'rgba(42, 157, 143, 0.42)');
        grad.addColorStop(0.8, 'rgba(59, 130, 246, 0.18)');
        grad.addColorStop(1, 'rgba(59, 130, 246, 0)');
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function renderOriginsHeatmapAndTable() {
    const muniStats = window.db.getMunicipalityStats();
    const totalUsers = muniStats.reduce((acc, m) => acc + m.usersCount, 0);

    // 1. KPIs superiors
    const kpiMunis = document.getElementById('origins-kpi-munis');
    const kpiUsers = document.getElementById('origins-kpi-users');
    const kpiTopName = document.getElementById('origins-kpi-top-name');

    if (kpiMunis) kpiMunis.textContent = muniStats.length;
    if (kpiUsers) kpiUsers.textContent = totalUsers;
    if (kpiTopName) kpiTopName.textContent = muniStats.length > 0 ? muniStats[0].name : '-';

    // 2. Taula Top Poblacions
    const originsTbody = document.getElementById('origins-tbody');
    if (originsTbody) {
      originsTbody.innerHTML = '';
      if (muniStats.length === 0) {
        originsTbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--text-muted); padding:18px;">Encara no hi ha poblacions registrades. Entra amb el teu nom i població per inaugurar el Mapa de Calor!</td></tr>`;
      } else {
        muniStats.forEach(item => {
          const tr = document.createElement('tr');
          tr.className = 'origins-row-clickable';
          let rankBadge = `#${item.rank}`;
          if (item.rank === 1) rankBadge = `<span class="rank-badge rank-1">🥇</span>`;
          else if (item.rank === 2) rankBadge = `<span class="rank-badge rank-2">🥈</span>`;
          else if (item.rank === 3) rankBadge = `<span class="rank-badge rank-3">🥉</span>`;

          tr.innerHTML = `
            <td style="width: 54px;">${rankBadge}</td>
            <td>
              <div class="origins-muni-cell">
                <strong>📍 ${escapeHTML(item.name)}</strong>
                <div class="origins-progress-track">
                  <div class="origins-progress-fill" style="width: ${Math.max(6, item.percentage)}%;"></div>
                </div>
              </div>
            </td>
            <td style="font-weight: 800; color: #522415;">
              ${item.usersCount} <span style="font-size:0.76rem; color:var(--text-muted); font-weight:600;">(${item.percentage}%)</span>
            </td>
            <td style="font-weight: 800; color: var(--accent-red); text-align:right;">🎄 ${item.visitsCount}</td>
          `;

          tr.addEventListener('click', () => {
            if (originsMap && item.lat && item.lng) {
              originsMap.flyTo([item.lat, item.lng], 12, { duration: 0.8 });
              const mk = originsMarkerByKey[item.name.toLowerCase()];
              if (mk) mk.openPopup();
            }
          });
          originsTbody.appendChild(tr);
        });
      }
    }

    // 3. Mapa de Calor amb Leaflet
    setTimeout(() => {
      const oMap = ensureOriginsHeatmapMap();
      if (!oMap) return;
      oMap.invalidateSize();

      if (originsMarkersLayer) originsMarkersLayer.clearLayers();
      Object.keys(originsMarkerByKey).forEach(k => delete originsMarkerByKey[k]);

      const maxUsers = Math.max(...muniStats.map(m => m.usersCount), 1);
      const bounds = [];

      muniStats.forEach(item => {
        if (!item.lat || !item.lng) return;
        bounds.push([item.lat, item.lng]);
        const ratio = item.usersCount / maxUsers;
        const heatClass = ratio >= 0.7 ? 'heat-pin-hot' : (ratio >= 0.35 ? 'heat-pin-warm' : 'heat-pin-cool');

        const icon = L.divIcon({
          className: 'custom-origins-heat-icon',
          html: `
            <div class="origins-heat-pin ${heatClass}" title="${escapeHTML(item.name)}: ${item.usersCount} participants">
              <span>${item.usersCount}</span>
            </div>
          `,
          iconSize: [34, 34],
          iconAnchor: [17, 17],
          popupAnchor: [0, -16]
        });

        const marker = L.marker([item.lat, item.lng], { icon });
        marker.bindPopup(`
          <div style="text-align:center; padding:4px 6px;">
            <div style="font-weight:900; color:#7a1a12; font-size:0.98rem; margin-bottom:4px;">📍 ${escapeHTML(item.name)}</div>
            <div style="font-size:0.84rem; font-weight:700; color:#1b4332;">👥 <strong>${item.usersCount}</strong> ${item.usersCount === 1 ? 'participant' : 'participants'} (${item.percentage}%)</div>
            <div style="font-size:0.82rem; font-weight:700; color:#522415; margin-top:2px;">🎄 <strong>${item.visitsCount}</strong> pessebres visitats</div>
          </div>
        `);
        originsMarkersLayer.addLayer(marker);
        originsMarkerByKey[item.name.toLowerCase()] = marker;
      });

      if (bounds.length === 1) {
        oMap.setView(bounds[0], 11);
      } else if (bounds.length > 1) {
        oMap.fitBounds(bounds, { padding: [35, 35], maxZoom: 11 });
      } else {
        oMap.setView([41.9461, 2.0211], 9);
      }

      drawOriginsThermalOverlay();
    }, 120);
  }

  // 9. IDENTIFICACIÓ ULTRA-FÀCIL (NOM + POBLACIÓ) I GESTIÓ D'USUARI
  let isAdminAuthMode = false;

  function updateAuthModalMode(adminMode) {
    isAdminAuthMode = Boolean(adminMode);
    const muniGroup = document.getElementById('auth-muni-group');
    const adminPassGroup = document.getElementById('auth-admin-pass-group');
    const authHeaderTitle = document.getElementById('auth-header-title');
    const authHeaderSub = document.getElementById('auth-header-sub');
    const authSubmitBtn = document.getElementById('auth-submit-btn');
    const btnToggleAdmin = document.getElementById('btn-toggle-admin-mode');
    const uInput = document.getElementById('auth-username');
    const pInput = document.getElementById('auth-password');

    if (isAdminAuthMode) {
      if (muniGroup) muniGroup.style.display = 'none';
      if (adminPassGroup) adminPassGroup.style.display = 'block';
      if (authHeaderTitle) authHeaderTitle.textContent = "Accés Administrador";
      if (authHeaderSub) authHeaderSub.textContent = "Introdueix la clau d'administrador per gestionar els pessebres i participants.";
      if (authSubmitBtn) authSubmitBtn.textContent = "🔑 ENTRAR COM A ADMIN";
      if (btnToggleAdmin) btnToggleAdmin.textContent = "🎄 Tornar a l'entrada de participants";
      if (uInput && uInput.value.trim().toLowerCase() !== 'admin') {
        uInput.value = 'admin';
      }
      setTimeout(() => { if (pInput) pInput.focus(); }, 80);
    } else {
      if (muniGroup) muniGroup.style.display = 'block';
      if (adminPassGroup) adminPassGroup.style.display = 'none';
      if (authHeaderTitle) authHeaderTitle.textContent = "Entra a la Ruta";
      if (authHeaderSub) authHeaderSub.textContent = "Posa només el teu nom i de quin poble vens per marcar els pessebres i sumar al Mapa de Calor!";
      if (authSubmitBtn) authSubmitBtn.textContent = "🎄 ENTRAR A LA RUTA";
      if (btnToggleAdmin) btnToggleAdmin.textContent = "🔒 Accés Administrador";
      if (uInput && uInput.value.trim().toLowerCase() === 'admin') {
        uInput.value = '';
      }
    }
  }

  window.openAuthModal = function() {
    const currentUser = window.db.getCurrentUser();
    renderUserProfile();
    if (!currentUser) {
      updateAuthModalMode(false);
    }
    showModal('modal-profile');
    if (!currentUser) {
      setTimeout(() => {
        const uInput = document.getElementById('auth-username');
        if (uInput) uInput.focus();
      }, 150);
    }
  };

  function renderUserProfile() {
    const currentUser = window.db.getCurrentUser();
    const btnOpenAuth = document.getElementById('btn-open-auth');
    const userLoggedPill = document.getElementById('user-logged-pill');
    const loggedUserName = document.getElementById('logged-user-name');
    const loggedUserVisits = document.getElementById('logged-user-visits');
    const btnOpenAdmin = document.getElementById('btn-open-admin');
    const profileViewLogged = document.getElementById('profile-view-logged');
    const profileViewAuth = document.getElementById('profile-view-auth');

    if (currentUser) {
      if (btnOpenAuth) btnOpenAuth.style.display = 'none';
      if (userLoggedPill) userLoggedPill.style.display = 'flex';
      if (loggedUserName) {
        loggedUserName.textContent = currentUser.municipality && currentUser.role !== 'ADMIN'
          ? `${currentUser.username} (${currentUser.municipality})`
          : currentUser.username;
      }

      const userVisits = window.db.getUserVisits(currentUser.id);
      const approvedCount = window.db.getApprovedPoints().length;
      if (loggedUserVisits) {
        loggedUserVisits.textContent = `${userVisits.length} / ${approvedCount} visitats`;
      }

      // Vistes del modal
      if (profileViewLogged) profileViewLogged.style.display = 'block';
      if (profileViewAuth) profileViewAuth.style.display = 'none';

      // Omplir dades del perfil dins del modal
      const profileName = document.getElementById('profile-username');
      if (profileName) profileName.textContent = currentUser.username;

      const profileMuni = document.getElementById('profile-municipality');
      if (profileMuni) {
        profileMuni.textContent = `📍 ${currentUser.municipality || 'Sant Feliu Sasserra'}`;
      }

      const visitedCountText = document.getElementById('profile-visited-count-text');
      if (visitedCountText) {
        visitedCountText.textContent = `${userVisits.length} de ${approvedCount} pessebres visitats`;
      }

      // Estat al Passeig de la Fama o Progrés En Curs
      const isAdminUser = currentUser.role === 'ADMIN' || currentUser.username.toLowerCase() === 'admin';
      const completedUsers = window.db.getCompletedRouteUsers();
      const myCompleted = completedUsers.find(u => u.id === currentUser.id);
      const rankEl = document.getElementById('profile-rank-text');
      if (rankEl) {
        if (isAdminUser) {
          rankEl.textContent = '⚙️ Administrador';
        } else if (myCompleted) {
          rankEl.textContent = `🌟 Passeig de la Fama (#${myCompleted.rank} · ${formatCompletionDate(myCompleted.completedAt)})`;
        } else {
          const pct = approvedCount > 0 ? Math.min(100, Math.round((userVisits.length / approvedCount) * 100)) : 0;
          rankEl.textContent = `🚶 En curs: ${userVisits.length} / ${approvedCount} pessebres (${pct}%)`;
        }
      }

      // Llista de pessebres creats per l'usuari (amb opció d'editar els autors en qualsevol moment)
      const visitedUl = document.getElementById('profile-visited-ul');
      if (visitedUl && visitedUl.parentNode) {
        let createdSection = document.getElementById('profile-created-section');
        if (!createdSection) {
          createdSection = document.createElement('div');
          createdSection.id = 'profile-created-section';
          createdSection.style.marginBottom = '14px';
          visitedUl.parentNode.insertBefore(createdSection, visitedUl.parentNode.firstChild);
        }
        const myCreatedPoints = !isAdminUser && window.db.canUserEditPointAuthors
          ? window.db.getPoints().filter(pt => window.db.canUserEditPointAuthors(currentUser, pt))
          : [];
        if (myCreatedPoints.length === 0) {
          createdSection.style.display = 'none';
          createdSection.innerHTML = '';
        } else {
          createdSection.style.display = 'block';
          const itemsHtml = myCreatedPoints.map(pt => `
            <li class="visited-list-item" style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 10px;">
              <div style="min-width:0;">
                <strong style="display:block; font-size:0.86rem;">🎄 ${escapeHTML(pt.name)}</strong>
                <div style="font-size:0.76rem; color:#6b5341; margin-top:2px;">👤 Autor/s: <strong>${escapeHTML(pt.submitted_by || 'Anònim')}</strong></div>
              </div>
              <button type="button" onclick="openEditAuthorsModal('${pt.id}')" style="background:#fdfbf7; border:1px solid #7a1a12; color:#7a1a12; font-size:0.72rem; font-weight:700; padding:4px 8px; border-radius:6px; cursor:pointer; white-space:nowrap; flex-shrink:0;">✏️ Editar autors</button>
            </li>
          `).join('');
          createdSection.innerHTML = `
            <div class="auth-visited-header" style="margin-bottom:6px;">Els teus pessebres creats (${myCreatedPoints.length})</div>
            <ul class="visited-list" style="margin-bottom:8px;">${itemsHtml}</ul>
          `;
        }
      }

      // Llista de visitats al modal
      if (visitedUl) {
        visitedUl.innerHTML = '';
        if (userVisits.length === 0) {
          visitedUl.innerHTML = '<li style="padding:10px; color:#888; font-size:0.85rem; text-align:center;">Encara no has visitat cap pessebre. Ves al mapa i clica a "HI HE ANAT"!</li>';
        } else {
          userVisits.forEach(v => {
            const pt = window.db.getPointById(v.nativity_point_id);
            if (pt) {
              const li = document.createElement('li');
              li.className = 'visited-list-item';
              const ballsStr = v.rating ? '🔴'.repeat(Number(v.rating)) : '';
              li.innerHTML = `
                <div>
                  <strong>🎄 ${escapeHTML(pt.name)}</strong>
                  ${ballsStr ? `<div style="font-size:0.75rem; margin-top:2px;">${ballsStr}</div>` : ''}
                </div>
                <span style="font-size:0.75rem; color:#0d4726; font-weight:800;">✓ Visitat</span>
              `;
              visitedUl.appendChild(li);
            }
          });
        }
      }

      // Mostrar botó Admin ÚNICAMENT a l'usuari admin autoritzat
      const isAdmin = currentUser.role === 'ADMIN' || currentUser.username.toLowerCase() === 'admin';
      if (isAdmin) {
        if (btnOpenAdmin) {
          btnOpenAdmin.style.display = 'flex';
          const pendingCount = window.db.getPendingPoints().length;
          const badge = document.getElementById('admin-pending-badge');
          if (badge) {
            badge.textContent = pendingCount;
            badge.style.display = pendingCount > 0 ? 'inline-block' : 'none';
          }
        }
      } else {
        if (btnOpenAdmin) btnOpenAdmin.style.display = 'none';
      }
    } else {
      if (btnOpenAuth) btnOpenAuth.style.display = 'flex';
      if (userLoggedPill) userLoggedPill.style.display = 'none';
      if (btnOpenAdmin) btnOpenAdmin.style.display = 'none';

      if (profileViewLogged) profileViewLogged.style.display = 'none';
      if (profileViewAuth) profileViewAuth.style.display = 'block';
    }
  }

  // AUTOCOMPLETAT DE MUNICIPIS DE CATALUNYA AL FORMULARI D'ENTRADA
  const authUsernameInput = document.getElementById('auth-username');
  const authMuniInput = document.getElementById('auth-municipality');
  const authMuniSuggestions = document.getElementById('auth-muni-suggestions');
  const btnToggleAdminMode = document.getElementById('btn-toggle-admin-mode');

  if (btnToggleAdminMode) {
    btnToggleAdminMode.addEventListener('click', () => {
      updateAuthModalMode(!isAdminAuthMode);
    });
  }

  // Si algú escriu 'admin' al camp de nom, mostra automàticament el camp de clau d'administrador
  if (authUsernameInput) {
    authUsernameInput.addEventListener('input', () => {
      const val = authUsernameInput.value.trim().toLowerCase();
      if (val === 'admin' && !isAdminAuthMode) {
        updateAuthModalMode(true);
      } else if (val !== 'admin' && isAdminAuthMode) {
        updateAuthModalMode(false);
      }
    });
  }

  function renderMuniSuggestions(query) {
    if (!authMuniSuggestions) return;
    const matches = window.db.searchMunicipalities(query, 8);
    if (matches.length === 0) {
      authMuniSuggestions.style.display = 'none';
      return;
    }

    authMuniSuggestions.innerHTML = '';
    matches.forEach(m => {
      const li = document.createElement('li');
      li.className = 'muni-suggestion-item';
      li.innerHTML = `
        <span class="muni-sug-name">📍 ${escapeHTML(m.name)}</span>
      `;
      li.addEventListener('mousedown', (e) => {
        e.preventDefault();
        if (authMuniInput) authMuniInput.value = m.name;
        authMuniSuggestions.style.display = 'none';
      });
      li.addEventListener('click', () => {
        if (authMuniInput) authMuniInput.value = m.name;
        authMuniSuggestions.style.display = 'none';
      });
      authMuniSuggestions.appendChild(li);
    });
    authMuniSuggestions.style.display = 'block';
  }

  if (authMuniInput) {
    authMuniInput.addEventListener('focus', () => {
      renderMuniSuggestions(authMuniInput.value);
    });
    authMuniInput.addEventListener('input', () => {
      renderMuniSuggestions(authMuniInput.value);
    });
    authMuniInput.addEventListener('blur', () => {
      setTimeout(() => {
        if (authMuniSuggestions) authMuniSuggestions.style.display = 'none';
      }, 180);
    });
  }

  // BOTÓ PER OBRIR IDENTIFICACIÓ / REGISTRE
  const btnOpenAuth = document.getElementById('btn-open-auth');
  if (btnOpenAuth) {
    btnOpenAuth.addEventListener('click', () => {
      window.openAuthModal();
    });
  }

  // CLIC A LA PÍNDOLA DE L'USUARI LOGUEJAT (PERFIL)
  const userLoggedPill = document.getElementById('user-logged-pill');
  if (userLoggedPill) {
    userLoggedPill.addEventListener('click', (e) => {
      if (e.target.id === 'btn-direct-logout') return;
      showModal('modal-profile');
    });
  }

  // FORMULARI D'ENTRADA ULTRA-FÀCIL (NOM + POBLACIÓ)
  const formUnifiedAuth = document.getElementById('form-unified-auth');
  if (formUnifiedAuth) {
    formUnifiedAuth.addEventListener('submit', async (e) => {
      e.preventDefault();
      const u = document.getElementById('auth-username').value;
      const m = authMuniInput ? authMuniInput.value : '';
      const p = document.getElementById('auth-password') ? document.getElementById('auth-password').value : '';
      const submitBtn = document.getElementById('auth-submit-btn');

      if (submitBtn) submitBtn.disabled = true;
      try {
        const res = await window.db.enterWithMunicipality(u, m, p);
        hideAllModals();
        if (res.isAdmin) {
          showToast("⚙️ Sessió d'Administrador iniciada!");
        } else if (res.isNew) {
          showToast(`🎉 Benvingut/da, ${res.user.username} (${res.user.municipality})!`);
        } else {
          showToast(`👋 Benvingut/da de nou, ${res.user.username} (${res.user.municipality})!`);
        }
        formUnifiedAuth.reset();
        updateAuthModalMode(false);
        renderUserProfile();
        renderApprovedMarkers(true);
        renderRankingTable();
        updateTopStats();
      } catch (err) {
        showToast('⚠️ ' + err.message);
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  // TANCAR SESSIÓ
  function doLogout() {
    window.db.logout();
    hideAllModals();
    showToast('👋 Sessió tancada.');
    renderUserProfile();
    renderApprovedMarkers();
    renderRankingTable();
    updateTopStats();
  }

  const btnDirectLogout = document.getElementById('btn-direct-logout');
  if (btnDirectLogout) {
    btnDirectLogout.addEventListener('click', (e) => {
      e.stopPropagation();
      doLogout();
    });
  }

  const btnLogout = document.getElementById('btn-logout');
  if (btnLogout) {
    btnLogout.addEventListener('click', doLogout);
  }

  // 10. PANEL D'ADMINISTRACIÓ (ACCEPTAR / REBUTJAR / EDITAR / ELIMINAR / USUARIS)
  const btnOpenAdmin = document.getElementById('btn-open-admin');
  const adminTabPending = document.getElementById('admin-tab-pending');
  const adminTabApproved = document.getElementById('admin-tab-approved');
  const adminTabUsers = document.getElementById('admin-tab-users');
  const adminTabTelegram = document.getElementById('admin-tab-telegram');
  const adminViewPending = document.getElementById('admin-view-pending');
  const adminViewApproved = document.getElementById('admin-view-approved');
  const adminViewUsers = document.getElementById('admin-view-users');
  const adminViewTelegram = document.getElementById('admin-view-telegram');

  function activateAdminTab(tabName) {
    const map = [
      ['pending', adminTabPending, adminViewPending],
      ['approved', adminTabApproved, adminViewApproved],
      ['users', adminTabUsers, adminViewUsers],
      ['telegram', adminTabTelegram, adminViewTelegram]
    ];
    map.forEach(([key, tabEl, viewEl]) => {
      if (tabEl) tabEl.classList.toggle('active', key === tabName);
      if (viewEl) viewEl.style.display = key === tabName ? 'block' : 'none';
    });
    if (tabName === 'telegram') {
      syncTelegramSettingsUI();
    }
  }

  function syncTelegramSettingsUI() {
    if (!window.db || !window.db.getTelegramConfig) return;
    const cfg = window.db.getTelegramConfig();
    const elEnabled = document.getElementById('tg-enabled');
    const elToken = document.getElementById('tg-bot-token');
    const elChat = document.getElementById('tg-chat-id');
    const elNewP = document.getElementById('tg-evt-new-pessebre');
    const elEditP = document.getElementById('tg-evt-edit-pessebre');
    const elNewU = document.getElementById('tg-evt-new-user');
    const elVisits = document.getElementById('tg-evt-visits');
    const elRatings = document.getElementById('tg-evt-ratings');
    const elCompleted = document.getElementById('tg-evt-completed');

    if (elEnabled) elEnabled.checked = Boolean(cfg.enabled);
    if (elToken) elToken.value = cfg.botToken || '';
    if (elChat) elChat.value = cfg.chatId || '';
    if (elNewP) elNewP.checked = cfg.events.newPessebre !== false;
    if (elEditP) elEditP.checked = cfg.events.editPessebre !== false;
    if (elNewU) elNewU.checked = cfg.events.newUser !== false;
    if (elVisits) elVisits.checked = cfg.events.visits !== false;
    if (elRatings) elRatings.checked = cfg.events.ratings !== false;
    if (elCompleted) elCompleted.checked = cfg.events.routeCompleted !== false;
  }

  function readTelegramFormConfig() {
    return {
      enabled: Boolean(document.getElementById('tg-enabled')?.checked),
      botToken: (document.getElementById('tg-bot-token')?.value || '').trim(),
      chatId: (document.getElementById('tg-chat-id')?.value || '').trim(),
      events: {
        newPessebre: Boolean(document.getElementById('tg-evt-new-pessebre')?.checked),
        editPessebre: Boolean(document.getElementById('tg-evt-edit-pessebre')?.checked),
        newUser: Boolean(document.getElementById('tg-evt-new-user')?.checked),
        visits: Boolean(document.getElementById('tg-evt-visits')?.checked),
        ratings: Boolean(document.getElementById('tg-evt-ratings')?.checked),
        routeCompleted: Boolean(document.getElementById('tg-evt-completed')?.checked)
      }
    };
  }

  function showTgStatus(text, isOk) {
    const el = document.getElementById('tg-status-msg');
    if (!el) return;
    el.style.display = 'block';
    el.classList.remove('is-ok', 'is-err');
    el.classList.add(isOk ? 'is-ok' : 'is-err');
    el.textContent = text;
  }

  btnOpenAdmin.addEventListener('click', () => {
    renderAdminPanel();
    syncTelegramSettingsUI();
    showModal('modal-admin');
  });

  adminTabPending.addEventListener('click', () => activateAdminTab('pending'));
  adminTabApproved.addEventListener('click', () => activateAdminTab('approved'));
  if (adminTabUsers) adminTabUsers.addEventListener('click', () => activateAdminTab('users'));
  if (adminTabTelegram) adminTabTelegram.addEventListener('click', () => activateAdminTab('telegram'));

  const btnTgDetectChat = document.getElementById('btn-tg-detect-chat');
  if (btnTgDetectChat) {
    btnTgDetectChat.addEventListener('click', async () => {
      const token = (document.getElementById('tg-bot-token')?.value || '').trim();
      if (!token) {
        showTgStatus('⚠️ Enganxa primer el Bot Token de @BotFather.', false);
        return;
      }
      btnTgDetectChat.disabled = true;
      const prevTxt = btnTgDetectChat.textContent;
      btnTgDetectChat.textContent = '🔍 ...';
      try {
        const res = await window.db.detectTelegramChatId(token);
        if (res.ok) {
          const chatEl = document.getElementById('tg-chat-id');
          if (chatEl) chatEl.value = res.chatId;
          const who = res.label ? ` (${res.label})` : '';
          showTgStatus(`✅ Chat ID detectat: ${res.chatId}${who}! Ara prem «Enviar prova» i «Desar configuració».`, true);
          showToast(`✅ Chat ID detectat: ${res.chatId}`);
        } else {
          showTgStatus(`⚠️ ${res.error}`, false);
        }
      } finally {
        btnTgDetectChat.disabled = false;
        btnTgDetectChat.textContent = prevTxt;
      }
    });
  }

  const btnTgSave = document.getElementById('btn-tg-save');
  if (btnTgSave) {
    btnTgSave.addEventListener('click', async () => {
      const cfg = readTelegramFormConfig();
      if (cfg.enabled && (!cfg.botToken || !cfg.chatId)) {
        showTgStatus('⚠️ Cal introduir el Bot Token i el Chat ID per activar els avisos.', false);
        return;
      }
      btnTgSave.disabled = true;
      try {
        await window.db.saveTelegramConfig(cfg);
        showTgStatus(
          cfg.enabled
            ? '✅ Configuració desada i sincronitzada! Els avisos de Telegram estan actius.'
            : '💾 Configuració desada (avisos de Telegram pausats).',
          true
        );
        showToast('✈️ Configuració de Telegram desada!');
      } finally {
        btnTgSave.disabled = false;
      }
    });
  }

  const btnTgTest = document.getElementById('btn-tg-test');
  if (btnTgTest) {
    btnTgTest.addEventListener('click', async () => {
      const cfg = readTelegramFormConfig();
      if (!cfg.botToken || !cfg.chatId) {
        showTgStatus('⚠️ Introdueix primer el Bot Token i el Chat ID.', false);
        return;
      }
      btnTgTest.disabled = true;
      const prevTxt = btnTgTest.textContent;
      btnTgTest.textContent = '📨 Enviant...';
      try {
        const res = await window.db.sendTelegramTest(cfg);
        if (res.ok) {
          showTgStatus('✅ Missatge de prova enviat! Mira el teu Telegram.', true);
          showToast('📨 Missatge de prova enviat a Telegram!');
        } else {
          showTgStatus(`❌ Error enviant a Telegram: ${res.error}`, false);
        }
      } finally {
        btnTgTest.disabled = false;
        btnTgTest.textContent = prevTxt;
      }
    });
  }

  const btnTogglePessebreReg = document.getElementById('btn-toggle-pessebre-registration');
  if (btnTogglePessebreReg) {
    btnTogglePessebreReg.addEventListener('click', async () => {
      const currentlyClosed = window.db.isPessebreRegistrationClosed();
      const nextClosed = !currentlyClosed;
      btnTogglePessebreReg.disabled = true;
      try {
        await window.db.setPessebreRegistrationClosed(nextClosed);
        syncPessebreRegistrationStatusUI();
        if (nextClosed) {
          showToast('🔒 S\'ha desactivat l\'opció de registrar més pessebres.');
        } else {
          showToast('🔓 S\'ha tornat a activar el registre de nous pessebres!');
        }
      } finally {
        btnTogglePessebreReg.disabled = false;
      }
    });
  }

  const btnAdminAddDirect = document.getElementById('btn-admin-add-pessebre-direct');
  if (btnAdminAddDirect) {
    btnAdminAddDirect.addEventListener('click', () => {
      openAddPessebreModalForUser(true);
    });
  }

  // EXPORTACIÓ GPX 1.1 DELS PUNTS DE PESSEBRES (EXCLUSIU PER A L'ADMIN)
  function isCurrentUserAdmin() {
    const u = window.db.getCurrentUser();
    return Boolean(u && (u.role === 'ADMIN' || (u.username && u.username.toLowerCase() === 'admin')));
  }

  function escapeXML(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function toValidIsoTime(dateLike) {
    if (!dateLike) return '';
    const d = new Date(dateLike);
    return Number.isNaN(d.getTime()) ? '' : d.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  function haversineMeters(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = deg => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function orderItemsByNearestNeighbor(items) {
    if (items.length <= 2) return items.slice();
    const remaining = items.slice(1);
    const ordered = [items[0]];
    while (remaining.length > 0) {
      const last = ordered[ordered.length - 1];
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const d = haversineMeters(last.lat, last.lng, remaining[i].lat, remaining[i].lng);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      ordered.push(remaining.splice(bestIdx, 1)[0]);
    }
    return ordered;
  }

  function buildTrackPointsWithTimestamps(items, optimizeOrder = true) {
    const baseOrdered = optimizeOrder ? orderItemsByNearestNeighbor(items) : items.slice();
    const rawPts = baseOrdered.map(it => ({ lat: it.lat, lng: it.lng }));

    // Strava rebutja tracks amb 1 sol punt (distància 0): afegim un segon punt a ~11 m
    if (rawPts.length === 1) {
      rawPts.push({ lat: rawPts[0].lat + 0.0001, lng: rawPts[0].lng });
    }

    // Calculem increments de temps realistes (~4,5 km/h = 1,25 m/s, mínim 15 s entre punts)
    const stepSeconds = [0];
    let totalSeconds = 0;
    for (let i = 1; i < rawPts.length; i++) {
      const dist = haversineMeters(rawPts[i - 1].lat, rawPts[i - 1].lng, rawPts[i].lat, rawPts[i].lng);
      const dt = Math.max(15, Math.round(dist / 1.25));
      totalSeconds += dt;
      stepSeconds.push(totalSeconds);
    }

    // Col·loquem tots els <time> estrictament en el passat (acaba 5 minuts abans d'ara)
    // perquè Strava mai rebutgi el fitxer per dates futures
    const endMs = Date.now() - 5 * 60 * 1000;
    const startMs = endMs - totalSeconds * 1000;
    const defaultEle = '615.0'; // Altitud mitjana de Sant Feliu Sasserra (m)

    return rawPts.map((p, idx) => ({
      latStr: p.lat.toFixed(6),
      lonStr: p.lng.toFixed(6),
      ele: defaultEle,
      timeIso: new Date(startMs + stepSeconds[idx] * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z')
    }));
  }

  function getAdminGpxItems(scope = 'approved') {
    const approvedPoints = window.db.getApprovedPoints();
    const pendingPoints = window.db
      .getPendingPoints()
      .slice()
      .sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
    const rejectedPoints = window.db
      .getPoints()
      .filter(p => p.status === 'REJECTED')
      .sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));

    const rawList = [];
    approvedPoints.forEach((pt, idx) => rawList.push({ pt, mapNumber: idx + 1 }));
    if (scope === 'approved_pending' || scope === 'all') {
      pendingPoints.forEach(pt => rawList.push({ pt, mapNumber: null }));
    }
    if (scope === 'all') {
      rejectedPoints.forEach(pt => rawList.push({ pt, mapNumber: null }));
    }

    const validItems = [];
    let skippedCount = 0;
    rawList.forEach(item => {
      const lat = Number(item.pt.latitude);
      const lng = Number(item.pt.longitude);
      if (isValidLatLng(lat, lng)) {
        validItems.push({ ...item, lat, lng });
      } else {
        skippedCount++;
      }
    });

    return {
      items: validItems,
      skippedCount,
      counts: {
        approved: approvedPoints.length,
        pending: pendingPoints.length,
        rejected: rejectedPoints.length,
        total: approvedPoints.length + pendingPoints.length + rejectedPoints.length
      }
    };
  }

  function buildPessebresGpxXml({ items, scope = 'approved', format = 'universal', numbered = true, optimizeOrder = true }) {
    const includeWaypoints = format === 'universal' || format === 'waypoints';
    const includeTrack = format === 'universal' || format === 'strava';
    const isPureStrava = format === 'strava';

    const trackPts = includeTrack ? buildTrackPointsWithTimestamps(items, optimizeOrder) : [];
    const metaTimeIso = trackPts.length > 0
      ? trackPts[0].timeIso
      : new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

    const scopeMeta = {
      approved: {
        titleSuffix: 'Pessebres Aprovats',
        descLabel: 'pessebres aprovats de la ruta oficial'
      },
      approved_pending: {
        titleSuffix: 'Aprovats i Pendents',
        descLabel: 'pessebres aprovats i pendents de validació'
      },
      all: {
        titleSuffix: 'Tots els Pessebres',
        descLabel: 'tots els pessebres registrats (aprovats, pendents i rebutjats)'
      }
    }[scope] || {
      titleSuffix: 'Pessebres Aprovats',
      descLabel: 'pessebres de la ruta'
    };

    let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity;
    items.forEach(({ lat, lng }) => {
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLon) minLon = lng;
      if (lng > maxLon) maxLon = lng;
    });

    const maxApprovedNum = items.reduce((m, it) => (it.mapNumber && it.mapNumber > m ? it.mapNumber : m), 0);
    const padWidth = maxApprovedNum >= 100 ? 3 : (maxApprovedNum >= 10 ? 2 : 1);

    const statusLabelMap = {
      APPROVED: 'Aprovat',
      PENDING: 'Pendent',
      REJECTED: 'Rebutjat'
    };
    const symbolMap = {
      APPROVED: 'Flag, Red',
      PENDING: 'Flag, Blue',
      REJECTED: 'Flag, Gray'
    };

    const prepared = includeWaypoints ? items.map(({ pt, mapNumber, lat, lng }) => {
      const latStr = lat.toFixed(6);
      const lonStr = lng.toFixed(6);
      const statusLabel = statusLabelMap[pt.status] || pt.status || 'Desconegut';
      const sym = symbolMap[pt.status] || 'Flag, Red';
      const typeLabel = pt.status === 'APPROVED' ? 'Pessebre' : `Pessebre (${statusLabel})`;

      let wptName = (pt.name || 'Pessebre sense nom').trim();
      if (pt.status === 'APPROVED') {
        if (numbered && mapNumber !== null) {
          const numStr = String(mapNumber).padStart(padWidth, '0');
          wptName = `${numStr}. ${wptName}`;
        }
      } else if (pt.status === 'PENDING') {
        wptName = `[PENDENT] ${wptName}`;
      } else if (pt.status === 'REJECTED') {
        wptName = `[REBUTJAT] ${wptName}`;
      }

      const author = (pt.submitted_by || '').trim() || 'Organització';
      const proposerInfo = window.db.getPointProposerInfo ? window.db.getPointProposerInfo(pt) : null;
      const visitCount = window.db.getVisitCountForPoint ? window.db.getVisitCountForPoint(pt.id) : 0;
      const ratingStats = window.db.getPointRatingStats ? window.db.getPointRatingStats(pt.id) : { count: 0, average: 0 };
      const muni = (pt.municipality || 'Sant Feliu Sasserra').trim();

      const cmtParts = [`Autor/s: ${author}`, `Estat: ${statusLabel}`, `Visites: ${visitCount}`];
      if (ratingStats.count > 0) {
        cmtParts.push(`Valoració: ${ratingStats.average}/5 (${ratingStats.count})`);
      }
      const cmt = cmtParts.join(' | ');

      const descLines = [];
      if (pt.description && pt.description.trim()) {
        descLines.push(pt.description.trim());
      }
      if (mapNumber !== null) {
        descLines.push(`Número al mapa: #${mapNumber}`);
      }
      descLines.push(`Autor/s: ${author}`);
      if (proposerInfo && proposerInfo.username) {
        const pMuni = proposerInfo.municipality ? ` (${proposerInfo.municipality})` : '';
        descLines.push(`Compte proposador: @${proposerInfo.username}${pMuni}`);
      }
      descLines.push(`Municipi: ${muni}`);
      descLines.push(`Estat: ${statusLabel}`);
      descLines.push(`Visites registrades: ${visitCount}`);
      if (ratingStats.count > 0) {
        descLines.push(`Valoració mitjana: ${ratingStats.average}/5 (${ratingStats.count} ${ratingStats.count === 1 ? 'vot' : 'vots'})`);
      }
      descLines.push(`Coordenades: ${latStr}, ${lonStr}`);

      return {
        latStr,
        lonStr,
        timeIso: toValidIsoTime(pt.created_at),
        name: wptName,
        cmt,
        desc: descLines.join('\n'),
        gmapsUrl: `https://www.google.com/maps?q=${latStr},${lonStr}`,
        sym,
        typeLabel
      };
    }) : [];

    const lines = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<gpx creator="Ruta dels Pessebres 2026" version="1.1" xmlns="http://www.topografix.com/GPX/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">'
    ];

    if (isPureStrava) {
      lines.push(
        '  <metadata>',
        `    <name>${escapeXML(`Ruta dels Pessebres 2026 - ${scopeMeta.titleSuffix}`)}</name>`,
        `    <time>${escapeXML(metaTimeIso)}</time>`,
        '  </metadata>'
      );
    } else {
      lines.push(
        '  <metadata>',
        `    <name>${escapeXML(`Ruta dels Pessebres 2026 - ${scopeMeta.titleSuffix}`)}</name>`,
        `    <desc>${escapeXML(`Exportació GPX amb ${items.length} ${scopeMeta.descLabel} a Sant Feliu Sasserra.`)}</desc>`,
        '    <author>',
        '      <name>Organització Ruta dels Pessebres 2026</name>',
        '    </author>',
        '    <link href="https://eloibertranscb.github.io/RUTA-PESSEBRES-2026/">',
        '      <text>Ruta dels Pessebres 2026</text>',
        '    </link>',
        `    <time>${escapeXML(metaTimeIso)}</time>`,
        '    <keywords>pessebres, Sant Feliu Sasserra, ruta, Nadal 2026, waypoints</keywords>',
        `    <bounds minlat="${minLat.toFixed(6)}" minlon="${minLon.toFixed(6)}" maxlat="${maxLat.toFixed(6)}" maxlon="${maxLon.toFixed(6)}"/>`,
        '  </metadata>'
      );
    }

    if (includeWaypoints) {
      prepared.forEach(w => {
        lines.push(`  <wpt lat="${w.latStr}" lon="${w.lonStr}">`);
        lines.push('    <ele>615.0</ele>');
        if (w.timeIso) {
          lines.push(`    <time>${escapeXML(w.timeIso)}</time>`);
        }
        lines.push(`    <name>${escapeXML(w.name)}</name>`);
        lines.push(`    <cmt>${escapeXML(w.cmt)}</cmt>`);
        lines.push(`    <desc>${escapeXML(w.desc)}</desc>`);
        lines.push('    <src>Ruta dels Pessebres 2026</src>');
        lines.push(`    <link href="${escapeXML(w.gmapsUrl)}">`);
        lines.push('      <text>Veure a Google Maps</text>');
        lines.push('    </link>');
        lines.push(`    <sym>${escapeXML(w.sym)}</sym>`);
        lines.push(`    <type>${escapeXML(w.typeLabel)}</type>`);
        lines.push('  </wpt>');
      });
    }

    if (includeTrack && trackPts.length > 0) {
      lines.push('  <trk>');
      lines.push(`    <name>${escapeXML(`Ruta dels Pessebres 2026 - ${scopeMeta.titleSuffix}`)}</name>`);
      lines.push('    <type>hiking</type>');
      lines.push('    <trkseg>');
      trackPts.forEach(tp => {
        lines.push(`      <trkpt lat="${tp.latStr}" lon="${tp.lonStr}">`);
        lines.push(`        <ele>${tp.ele}</ele>`);
        lines.push(`        <time>${tp.timeIso}</time>`);
        lines.push('      </trkpt>');
      });
      lines.push('    </trkseg>');
      lines.push('  </trk>');
    }

    lines.push('</gpx>');
    return lines.join('\n') + '\n';
  }

  function syncAdminGpxExportUI() {
    const scopeEl = document.getElementById('admin-gpx-scope');
    const formatEl = document.getElementById('admin-gpx-format');
    const numberedEl = document.getElementById('admin-gpx-numbered');
    const optimizeEl = document.getElementById('admin-gpx-optimize-order');
    const summaryEl = document.getElementById('admin-gpx-summary');
    const btnEl = document.getElementById('btn-admin-export-gpx');
    const labelEl = document.getElementById('btn-admin-export-gpx-label');
    if (!btnEl) return;

    const scope = scopeEl ? scopeEl.value : 'approved';
    const format = formatEl ? formatEl.value : 'universal';
    const { items, counts } = getAdminGpxItems(scope);

    if (numberedEl) {
      numberedEl.disabled = format === 'strava';
    }
    if (optimizeEl) {
      optimizeEl.disabled = format === 'waypoints';
    }

    if (labelEl) {
      labelEl.textContent = `Descarregar GPX (${items.length})`;
    }
    btnEl.disabled = items.length === 0;

    if (summaryEl) {
      const parts = [`${counts.approved} aprovats`];
      if (counts.pending > 0) parts.push(`${counts.pending} pendents`);
      if (counts.rejected > 0) parts.push(`${counts.rejected} rebutjats`);
      const compatHint = format === 'strava'
        ? 'Track pur amb <trk>/<trkpt> + elevació i temps (ideal per Strava Routes i Activitats).'
        : (format === 'waypoints'
          ? 'Només waypoints <wpt> sense línia (Garmin, Wikiloc, OsmAnd, OruxMaps, GPX Studio).'
          : 'Inclou waypoints <wpt> + track <trk> (Strava, Wikiloc, Garmin, OsmAnd, OruxMaps).');
      summaryEl.textContent = `${parts.join(' · ')} · ${compatHint}`;
    }
  }

  window.adminExportGPX = function(customOptions = {}) {
    if (!isCurrentUserAdmin()) {
      showToast('⚠️ Només l\'administrador pot descarregar el fitxer GPX.');
      return;
    }

    const scopeEl = document.getElementById('admin-gpx-scope');
    const formatEl = document.getElementById('admin-gpx-format');
    const numberedEl = document.getElementById('admin-gpx-numbered');
    const optimizeEl = document.getElementById('admin-gpx-optimize-order');

    const scope = customOptions.scope || (scopeEl ? scopeEl.value : 'approved');
    const format = customOptions.format || (formatEl ? formatEl.value : 'universal');
    const numbered = customOptions.numbered !== undefined ? Boolean(customOptions.numbered) : Boolean(!numberedEl || numberedEl.checked);
    const optimizeOrder = customOptions.optimizeOrder !== undefined ? Boolean(customOptions.optimizeOrder) : Boolean(!optimizeEl || optimizeEl.checked);

    const { items, skippedCount } = getAdminGpxItems(scope);
    if (items.length === 0) {
      showToast('⚠️ No hi ha cap pessebre amb coordenades vàlides per exportar en aquesta selecció.');
      return;
    }

    const gpxXml = buildPessebresGpxXml({ items, scope, format, numbered, optimizeOrder });
    const today = new Date();
    const dateFile = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const scopeSlug = scope === 'approved_pending'
      ? '_Aprovats_i_Pendents'
      : (scope === 'all' ? '_Tots' : '');
    const formatSlug = format === 'strava'
      ? '_Strava'
      : (format === 'waypoints' ? '_Waypoints' : '');
    const filename = `Ruta_Pessebres_2026${scopeSlug}${formatSlug}_${dateFile}.gpx`;

    const blob = new Blob([gpxXml], { type: 'application/gpx+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    const skippedNote = skippedCount > 0 ? ` (${skippedCount} omesos sense coordenades vàlides)` : '';
    const formatNote = format === 'strava'
      ? ' (format Strava)'
      : (format === 'waypoints' ? ' (waypoints)' : ' (punts + track)');
    showToast(`🧭 GPX descarregat amb ${items.length} ${items.length === 1 ? 'pessebre' : 'pessebres'}${formatNote}!${skippedNote}`);
  };

  const btnAdminExportGpx = document.getElementById('btn-admin-export-gpx');
  if (btnAdminExportGpx) {
    btnAdminExportGpx.addEventListener('click', () => {
      window.adminExportGPX();
    });
  }

  const adminGpxScopeSelect = document.getElementById('admin-gpx-scope');
  if (adminGpxScopeSelect) {
    adminGpxScopeSelect.addEventListener('change', () => {
      syncAdminGpxExportUI();
    });
  }

  const adminGpxFormatSelect = document.getElementById('admin-gpx-format');
  if (adminGpxFormatSelect) {
    adminGpxFormatSelect.addEventListener('change', () => {
      syncAdminGpxExportUI();
    });
  }

  function renderAdminPanel() {
    syncPessebreRegistrationStatusUI();
    syncAdminGpxExportUI();
    const pendingPoints = window.db.getPendingPoints();
    const allPoints = window.db.getPoints();
    const allUsers = window.db.getUsers().filter(u => u.role !== 'ADMIN' && u.username.toLowerCase() !== 'admin');

    document.getElementById('count-pending').textContent = pendingPoints.length;
    document.getElementById('count-all').textContent = allPoints.length;
    const countUsersEl = document.getElementById('count-users');
    if (countUsersEl) countUsersEl.textContent = allUsers.length;

    function buildAdminProposerBadgeHTML(pt, showWhenMissing = false) {
      const proposerInfo = window.db.getPointProposerInfo ? window.db.getPointProposerInfo(pt) : null;
      if (!proposerInfo || !proposerInfo.username) {
        if (!showWhenMissing) return '';
        return `<div class="admin-proposer-badge">🧾 Compte proposador: <span>No registrat</span></div>`;
      }
      const muniPart = proposerInfo.municipality ? ` (${escapeHTML(proposerInfo.municipality)})` : '';
      const isDifferent = (pt.submitted_by || '').trim().toLowerCase() !== proposerInfo.username.trim().toLowerCase();
      return `<div class="admin-proposer-badge ${isDifferent ? 'is-different' : ''}" title="Usuari que ha enviat la proposta des del seu compte">
        🧾 Proposat pel compte: <strong>@${escapeHTML(proposerInfo.username)}</strong>${muniPart}
      </div>`;
    }

    // Render Pendents
    const pendingContainer = document.getElementById('admin-pending-container');
    pendingContainer.innerHTML = '';

    if (pendingPoints.length === 0) {
      pendingContainer.innerHTML = `<p style="color:var(--text-muted); font-size:0.9rem; padding:12px 0;">No hi ha propostes pendents d'aprovació.</p>`;
    } else {
      pendingPoints.forEach(pt => {
        const card = document.createElement('div');
        card.className = 'admin-proposal-card';
        const gmapsCheckUrl = `https://www.google.com/maps?q=${encodeURIComponent(pt.latitude)},${encodeURIComponent(pt.longitude)}`;
        card.innerHTML = `
          <div class="admin-proposal-title">🎄 ${escapeHTML(pt.name)}</div>
          <div class="admin-proposal-meta">
            👤 Autor/s (públic): <strong>${escapeHTML(pt.submitted_by || 'Anònim')}</strong> | 📅 ${new Date(pt.created_at).toLocaleDateString()}
            <div>${buildAdminProposerBadgeHTML(pt, true)}</div>
          </div>
          ${pt.description ? `<p style="font-size:0.85rem; color:#444; margin-bottom:8px;">"${escapeHTML(pt.description)}"</p>` : ''}
          <div style="font-size:0.8rem; color:#666; margin-bottom:8px;">
            📍 Coordenades: ${pt.latitude}, ${pt.longitude}
            <a href="${gmapsCheckUrl}" target="_blank" rel="noopener noreferrer" style="margin-left:8px; color:#165a3c; font-weight:700; text-decoration:underline;">🗺️ Veure a Google Maps ↗</a>
          </div>
          <div class="admin-actions">
            <button class="btn-approve" onclick="adminApprovePoint('${pt.id}')">✓ ACCEPTAR</button>
            <button class="btn-reject" onclick="adminRejectPoint('${pt.id}')">✕ REBUTJAR</button>
            <button class="btn-edit" onclick="adminOpenEditModal('${pt.id}')">✏️ EDITAR</button>
          </div>
        `;
        pendingContainer.appendChild(card);
      });
    }

    // Render Tots / Aprovats
    const approvedContainer = document.getElementById('admin-approved-container');
    approvedContainer.innerHTML = '';

    allPoints.forEach(pt => {
      const card = document.createElement('div');
      card.className = 'admin-proposal-card';
      let statusBadge = '';
      if (pt.status === 'APPROVED') statusBadge = `<span style="background:#2a9d8f; color:white; padding:2px 8px; border-radius:10px; font-size:0.75rem;">APPROVED</span>`;
      else if (pt.status === 'PENDING') statusBadge = `<span style="background:#e5b869; color:#0b251a; padding:2px 8px; border-radius:10px; font-size:0.75rem;">PENDING</span>`;
      else statusBadge = `<span style="background:#a31c1c; color:white; padding:2px 8px; border-radius:10px; font-size:0.75rem;">REJECTED</span>`;

      const rStats = window.db.getPointRatingStats(pt.id);
      const rBadge = rStats.count > 0 ? ` | 🔴 <strong>${rStats.average}</strong>/5 (${rStats.count})` : '';
      const proposerBadge = buildAdminProposerBadgeHTML(pt, false);

      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div class="admin-proposal-title">🎄 ${escapeHTML(pt.name)}</div>
          <div>${statusBadge}</div>
        </div>
        <div class="admin-proposal-meta">
          👤 Autor/s: <strong>${escapeHTML(pt.submitted_by || 'Anònim')}</strong>${rBadge}
          ${proposerBadge ? `<div>${proposerBadge}</div>` : ''}
        </div>
        <div class="admin-actions">
          <button class="btn-edit" onclick="adminOpenEditModal('${pt.id}')">✏️ EDITAR</button>
          <button class="btn-delete" onclick="adminDeletePoint('${pt.id}')">🗑️ ELIMINAR</button>
        </div>
      `;
      approvedContainer.appendChild(card);
    });

    // Render Usuaris Registrats
    const usersContainer = document.getElementById('admin-users-container');
    if (usersContainer) {
      usersContainer.innerHTML = '';
      if (allUsers.length === 0) {
        usersContainer.innerHTML = `<p style="color:var(--text-muted); font-size:0.9rem; padding:12px 0;">Encara no hi ha cap participant registrat.</p>`;
      } else {
        allUsers.forEach(u => {
          const userVisitsCount = window.db.getUserVisits(u.id).length;
          const dateStr = u.created_at ? new Date(u.created_at).toLocaleDateString() : '-';
          const card = document.createElement('div');
          card.className = 'admin-proposal-card';
          card.style.display = 'flex';
          card.style.justifyContent = 'space-between';
          card.style.alignItems = 'center';
          card.style.gap = '12px';
          card.innerHTML = `
            <div>
              <div class="admin-proposal-title">🎅 ${escapeHTML(u.username)} <span style="font-size:0.8rem; font-weight:600; color:#7a1a12;">(📍 ${escapeHTML(u.municipality || 'Sant Feliu Sasserra')})</span></div>
              <div class="admin-proposal-meta" style="margin-bottom:0;">
                🎄 <strong>${userVisitsCount}</strong> pessebres visitats | 📅 Registrat: ${dateStr}
              </div>
            </div>
            <button class="btn-reject" onclick="adminDeleteUser('${u.id}', '${escapeHTML(u.username).replace(/'/g, "\\'")}')">🗑️ ESBORRAR</button>
          `;
          usersContainer.appendChild(card);
        });
      }
    }
  }

  // ACCIONS ADMIN
  window.adminApprovePoint = function(id) {
    window.db.updatePointStatus(id, 'APPROVED');
    showToast('✅ Pessebre acceptat! Ara apareix al mapa públic.');
    renderApprovedMarkers(true);
    renderAdminPanel();
  };

  window.adminRejectPoint = function(id) {
    window.db.updatePointStatus(id, 'REJECTED');
    showToast('❌ Pessebre rebutjat.');
    renderApprovedMarkers(true);
    renderAdminPanel();
  };

  window.adminDeletePoint = async function(id) {
    const pt = window.db.getPointById(id);
    const name = pt ? pt.name : 'aquest pessebre';
    if (confirm(`Estàs segur que vols eliminar definitivament el pessebre "${name}"?`)) {
      try {
        await window.db.deletePoint(id);
        showToast('🗑️ Pessebre eliminat definitivament.');
        if (map) map.closePopup();
        renderApprovedMarkers(true);
        renderAdminPanel();
        renderRankingTable();
        updateTopStats();
      } catch (err) {
        showToast('⚠️ Error eliminant el pessebre: ' + err.message);
      }
    }
  };

  window.adminDeleteUser = async function(userId, username) {
    if (confirm(`Estàs segur que vols esborrar l'usuari "${username}" i totes les seves visites i valoracions?`)) {
      await window.db.deleteUser(userId);
      showToast(`🗑️ Usuari "${username}" eliminat correctament.`);
      renderApprovedMarkers(true);
      renderAdminPanel();
      renderRankingTable();
      updateTopStats();
      renderUserProfile();
    }
  };

  let isAuthorsOnlyEditMode = false;

  function configureEditModalFields(authorsOnly) {
    isAuthorsOnlyEditMode = Boolean(authorsOnly);
    const groupCoords = document.getElementById('edit-group-coords');
    const groupDesc = document.getElementById('edit-group-description');
    const groupStatus = document.getElementById('edit-group-status');
    const nameInput = document.getElementById('edit-name');
    const modalTitle = document.querySelector('#modal-edit-pessebre .modal-title');

    if (isAuthorsOnlyEditMode) {
      if (groupCoords) groupCoords.style.display = 'none';
      if (groupDesc) groupDesc.style.display = 'none';
      if (groupStatus) groupStatus.style.display = 'none';
      if (nameInput) nameInput.readOnly = true;
      if (modalTitle) modalTitle.innerHTML = '<span>✏️</span> Editar Autor/s del Pessebre';
    } else {
      if (groupCoords) groupCoords.style.display = '';
      if (groupDesc) groupDesc.style.display = '';
      if (groupStatus) groupStatus.style.display = '';
      if (nameInput) nameInput.readOnly = false;
      if (modalTitle) modalTitle.innerHTML = '<span>✏️</span> Editar Pessebre';
    }
  }

  window.openEditAuthorsModal = function(id) {
    const pt = window.db.getPointById(id);
    const currentUser = window.db.getCurrentUser();
    if (!pt || !currentUser) return;
    if (!window.db.canUserEditPointAuthors(currentUser, pt)) {
      showToast('⚠️ Només el creador o un administrador pot editar els autors d\'aquest pessebre.');
      return;
    }

    configureEditModalFields(true);

    document.getElementById('edit-id').value = pt.id;
    document.getElementById('edit-name').value = pt.name;
    document.getElementById('edit-municipality').value = pt.municipality || 'Sant Feliu Sasserra';
    document.getElementById('edit-lat').value = pt.latitude;
    document.getElementById('edit-lng').value = pt.longitude;
    document.getElementById('edit-description').value = pt.description || '';
    const propEl = document.getElementById('edit-proposer');
    if (propEl) propEl.value = pt.submitted_by || '';
    document.getElementById('edit-status').value = pt.status;

    showModal('modal-edit-pessebre');
    setTimeout(() => {
      if (propEl) {
        propEl.focus();
        propEl.select();
      }
    }, 100);
  };

  window.adminOpenEditModal = function(id) {
    const pt = window.db.getPointById(id);
    if (!pt) return;

    configureEditModalFields(false);

    document.getElementById('edit-id').value = pt.id;
    document.getElementById('edit-name').value = pt.name;
    document.getElementById('edit-municipality').value = pt.municipality;
    document.getElementById('edit-lat').value = pt.latitude;
    document.getElementById('edit-lng').value = pt.longitude;
    const editPasteEl = document.getElementById('edit-coords-paste');
    if (editPasteEl) editPasteEl.value = '';
    document.getElementById('edit-description').value = pt.description || '';
    const propEl = document.getElementById('edit-proposer');
    if (propEl) propEl.value = pt.submitted_by || '';
    document.getElementById('edit-status').value = pt.status;

    showModal('modal-edit-pessebre');
  };

  const editCoordsPasteInput = document.getElementById('edit-coords-paste');
  const btnEditSelectMapLoc = document.getElementById('btn-edit-select-map-location');
  const btnEditOpenGmaps = document.getElementById('btn-edit-open-gmaps');

  if (editCoordsPasteInput) {
    const applyEditPaste = () => {
      const raw = editCoordsPasteInput.value.trim();
      if (!raw) return;
      const parsed = parseCoordinatesInput(raw);
      if (parsed && parsed.error === 'short_link') {
        showToast('⚠️ A Google Maps copia les coordenades (ex. 41.9461, 2.0211) en lloc de l\'enllaç curt.');
        return;
      }
      if (parsed && isValidLatLng(parsed.lat, parsed.lng)) {
        document.getElementById('edit-lat').value = parsed.lat.toFixed(6);
        document.getElementById('edit-lng').value = parsed.lng.toFixed(6);
        editCoordsPasteInput.value = `${parsed.lat.toFixed(6)}, ${parsed.lng.toFixed(6)}`;
        showToast('📍 Coordenades actualitzades des de Google Maps!');
      }
    };
    editCoordsPasteInput.addEventListener('change', applyEditPaste);
    editCoordsPasteInput.addEventListener('paste', () => setTimeout(applyEditPaste, 20));
  }

  if (btnEditSelectMapLoc) {
    btnEditSelectMapLoc.addEventListener('click', () => {
      mapSelectionTarget = 'edit';
      hideAllModals();
      enableMapLocationSelection();
    });
  }

  if (btnEditOpenGmaps) {
    btnEditOpenGmaps.addEventListener('click', () => {
      const lat = document.getElementById('edit-lat').value;
      const lng = document.getElementById('edit-lng').value;
      const url = (lat && lng)
        ? `https://www.google.com/maps?q=${encodeURIComponent(lat)},${encodeURIComponent(lng)}`
        : 'https://www.google.com/maps/@41.9461,2.0211,15z';
      window.open(url, '_blank', 'noopener,noreferrer');
    });
  }

  const formEditPessebre = document.getElementById('form-edit-pessebre');
  formEditPessebre.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-id').value;
    const name = document.getElementById('edit-name').value;
    const municipality = document.getElementById('edit-municipality').value;
    const lat = document.getElementById('edit-lat').value;
    const lng = document.getElementById('edit-lng').value;
    const description = document.getElementById('edit-description').value;
    const propEl = document.getElementById('edit-proposer');
    const submitted_by = propEl ? propEl.value : undefined;
    const status = document.getElementById('edit-status').value;

    openPopupPointId = id;
    window.db.updatePoint(id, {
      name,
      municipality,
      latitude: lat,
      longitude: lng,
      description,
      submitted_by,
      status
    });

    hideAllModals();
    showToast(isAuthorsOnlyEditMode ? '💾 Autor/s del pessebre actualitzats!' : '💾 Pessebre actualitzat correctament.');
    renderApprovedMarkers(true);
    renderAdminPanel();
    renderUserProfile();
  });

  // 11. TOAST NOTIFICACIONS
  function showToast(message) {
    const toast = document.getElementById('toast-notification');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3500);
  }

  // 12. UTILITATS
  function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
      tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
  }

  // Sincronització automàtica quan canvia la BD o arriba un canvi des de Supabase Cloud
  window.addEventListener('db:changed', () => {
    renderApprovedMarkers(true);
    updateTopStats();
    renderRankingTable();
    renderUserProfile();
    if (document.getElementById('modal-ranking').classList.contains('active') && currentRankingType === 'origins') {
      renderOriginsHeatmapAndTable();
    }
    if (document.getElementById('modal-admin').classList.contains('active')) {
      renderAdminPanel();
    }
  });

  // ÍNDEX SENSE SCROLL: màxim 2 columnes; si no hi cap, es redueix la lletra
  function layoutIndexColumns() {
    const ul = document.getElementById('index-panel-ul');
    if (!ul) return;
    ul.classList.remove('is-multicol');
    ul.style.gridTemplateRows = '';
    ul.style.removeProperty('--idx-fs');
    if (window.innerWidth <= 768) return;

    const header = document.querySelector('.index-panel-header');
    const pdfBtn = document.getElementById('btn-drawer-pdf');
    const reserved = 24 + 70 + (header ? header.offsetHeight + 12 : 0) + (pdfBtn ? pdfBtn.offsetHeight + 12 : 0);
    const avail = window.innerHeight - reserved;
    if (ul.scrollHeight <= avail) return;

    ul.classList.add('is-multicol');
    ul.style.gridTemplateRows = `repeat(${Math.ceil(ul.children.length / 2)}, auto)`;
    for (let fs = 15; fs >= 8; fs -= 0.5) {
      ul.style.setProperty('--idx-fs', fs + 'px');
      if (ul.scrollHeight <= avail) break;
    }
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layoutIndexColumns, 150);
  });

  // 13. GESTIÓ DEL DESPLEGABLE DE L'ÍNDEX A MÒBIL
  const indexPanel = document.getElementById('floating-index-panel');
  const indexToggle = document.getElementById('index-panel-toggle');
  const indexArrow = document.getElementById('index-toggle-arrow');

  function collapseIndexPanel() {
    if (indexPanel) {
      indexPanel.classList.add('is-collapsed');
      if (indexArrow) indexArrow.textContent = '▲';
      if (indexToggle) indexToggle.setAttribute('aria-expanded', 'false');
    }
  }

  function expandIndexPanel() {
    if (indexPanel) {
      indexPanel.classList.remove('is-collapsed');
      if (indexArrow) indexArrow.textContent = '▼';
      if (indexToggle) indexToggle.setAttribute('aria-expanded', 'true');
    }
  }

  function toggleIndexPanel() {
    if (indexPanel) {
      if (indexPanel.classList.contains('is-collapsed')) {
        expandIndexPanel();
      } else {
        collapseIndexPanel();
      }
    }
  }

  if (indexToggle) {
    indexToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleIndexPanel();
    });
  }

  // Tancar el desplegable si es clica fora d'ell a mòbil
  document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768 && indexPanel && !indexPanel.contains(e.target)) {
      collapseIndexPanel();
    }
  });

  // 14. EXPORTACIÓ DIRECTA DEL CARTELL I MAPA A4 (ULTRA RÀPID, PRECÍS I ESCALABLE FINS A 50+ PESSEBRES)
  let isExportingA4 = false;

  window.exportA4Document = async function() {
    if (isExportingA4) return;
    isExportingA4 = true;

    const btn = document.getElementById('btn-drawer-pdf');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span>⏳</span> Carregant mapa i generant...';
    }
    showToast('⏳ Descarregant mapa i preparant document A4...');

    const points = window.db.getApprovedPoints();
    const today = new Date();
    const dateFormatted = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;
    const dateFile = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    // Dimensions A4 horitzontal d'alta definició (2400 x 1700 px)
    const W = 2400;
    const H = 1700;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const mapW = 1380;
    const mapH = 1335;
    const mapX = 75;
    const mapY = 245;

    // Projecció Web Mercator (EPSG:3857) per a coincidència exacta 1:1 amb Leaflet i sense deformació
    const EARTH_R = 6378137;
    const lngToMercX = (lng) => EARTH_R * ((Number(lng) * Math.PI) / 180);
    const latToMercY = (lat) => EARTH_R * Math.log(Math.tan(Math.PI / 4 + ((Number(lat) * Math.PI) / 180) / 2));

    let minLng = 2.002, maxLng = 2.036;
    let minLat = 41.930, maxLat = 41.963;

    if (points.length > 0) {
      const lats = points.map(p => Number(p.latitude)).filter(n => !isNaN(n));
      const lngs = points.map(p => Number(p.longitude)).filter(n => !isNaN(n));
      if (lats.length > 0 && lngs.length > 0) {
        minLat = Math.min(...lats);
        maxLat = Math.max(...lats);
        minLng = Math.min(...lngs);
        maxLng = Math.max(...lngs);
      }
    }

    let minX = lngToMercX(minLng);
    let maxX = lngToMercX(maxLng);
    let minY = latToMercY(minLat);
    let maxY = latToMercY(maxLat);

    // Marge del 14% al voltant dels punts (mínim 600 metres)
    const padX = Math.max((maxX - minX) * 0.14, 600);
    const padY = Math.max((maxY - minY) * 0.14, 600);
    minX -= padX;
    maxX += padX;
    minY -= padY;
    maxY += padY;

    // Ajustar el bounding box a la proporció exacta del marc del mapa (mapW / mapH)
    // Així ArcGIS no altera l'enquadrament i cada marcador cau al mil·límetre exacte
    const targetAspect = mapW / mapH;
    const curSpanX = maxX - minX;
    const curSpanY = maxY - minY;
    if (curSpanX / curSpanY > targetAspect) {
      const newSpanY = curSpanX / targetAspect;
      const centerY = (minY + maxY) / 2;
      minY = centerY - newSpanY / 2;
      maxY = centerY + newSpanY / 2;
    } else {
      const newSpanX = curSpanY * targetAspect;
      const centerX = (minX + maxX) / 2;
      minX = centerX - newSpanX / 2;
      maxX = centerX + newSpanX / 2;
    }

    // Descarreguem la imatge del mapa en alta resolució (EPSG:3857)
    async function loadMap() {
      const bbox3857 = `${minX.toFixed(2)},${minY.toFixed(2)},${maxX.toFixed(2)},${maxY.toFixed(2)}`;
      const primaryUrl = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/export?bbox=${bbox3857}&bboxSR=3857&imageSR=3857&size=${mapW},${mapH}&dpi=144&format=jpg&f=image&_t=${Date.now()}`;
      const fallbackUrl = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/export?bbox=${bbox3857}&bboxSR=3857&imageSR=3857&size=960,929&format=jpg&f=image`;

      const tryFetch = async (url) => {
        const ctrl = new AbortController();
        const tid = setTimeout(() => ctrl.abort(), 9000);
        try {
          const res = await fetch(url, { signal: ctrl.signal });
          clearTimeout(tid);
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const blob = await res.blob();
          const objUrl = URL.createObjectURL(blob);
          return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve({ img, objUrl });
            img.onerror = () => {
              URL.revokeObjectURL(objUrl);
              resolve(null);
            };
            img.src = objUrl;
          });
        } catch (e) {
          clearTimeout(tid);
          return null;
        }
      };

      let result = await tryFetch(primaryUrl);
      if (!result) {
        result = await tryFetch(fallbackUrl);
      }
      return result;
    }

    let mapResult = null;
    try {
      mapResult = await loadMap();
    } catch (e) {
      console.warn('Error carregant mapa:', e);
    }

    try {
      // 1. Fons i marc decoratiu
      ctx.fillStyle = '#fffdfa';
      ctx.fillRect(0, 0, W, H);

      // Doble marc cartell
      ctx.strokeStyle = '#7a1a12';
      ctx.lineWidth = 10;
      ctx.strokeRect(30, 30, W - 60, H - 60);

      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 3;
      ctx.strokeRect(45, 45, W - 90, H - 90);

      // 2. Capçalera del cartell
      ctx.fillStyle = '#7a1a12';
      ctx.font = 'bold 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('🎄 RUTA OFICIAL 2026', 75, 105);

      // TÍTOL PRINCIPAL
      ctx.fillStyle = '#522415';
      ctx.font = '900 56px "Bodoni Moda", "Playfair Display", Georgia, serif';
      ctx.fillText('RUTA DELS PESSEBRES 2026', 75, 170);

      ctx.fillStyle = '#7a1a12';
      ctx.font = '900 28px "Bodoni Moda", "Playfair Display", Georgia, serif';
      ctx.fillText('SANT FELIU SASSERRA', 75, 210);

      // Meta dret
      ctx.textAlign = 'right';
      ctx.fillStyle = '#522415';
      ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(`Total: ${points.length} Pessebres`, W - 75, 115);

      ctx.fillStyle = '#7a6555';
      ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.fillText(`Data d'exportació: ${dateFormatted}`, W - 75, 155);

      ctx.fillStyle = '#a07855';
      ctx.font = '18px monospace';
      ctx.fillText('eloibertranscb.github.io/RUTA-PESSEBRES-2026', W - 75, 195);

      // Línia divisòria capçalera
      ctx.strokeStyle = '#7a1a12';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(75, 235);
      ctx.lineTo(W - 75, 235);
      ctx.stroke();

      // 3. Columna Esquerra: Mapa
      if (mapResult && mapResult.img && mapResult.img.naturalWidth > 0) {
        ctx.drawImage(mapResult.img, mapX, mapY, mapW, mapH);
      } else {
        ctx.fillStyle = '#eef2eb';
        ctx.fillRect(mapX, mapY, mapW, mapH);
        ctx.fillStyle = '#7a1a12';
        ctx.font = 'bold 24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Terme Municipal de Sant Feliu Sasserra', mapX + mapW / 2, mapY + mapH / 2);
      }

      // Marc del mapa
      ctx.strokeStyle = '#522415';
      ctx.lineWidth = 4;
      ctx.strokeRect(mapX, mapY, mapW, mapH);

      // Escalar radi dels marcadors del mapa segons la quantitat de pessebres perquè no es tapin
      const pinR = points.length > 38 ? 15 : (points.length > 22 ? 17.5 : 20);
      const pinFs = points.length > 38 ? 14 : (points.length > 22 ? 16 : 18);

      // Plot dels marcadors numerats sobre el mapa (amb projecció Mercator exacta)
      points.forEach((pt, idx) => {
        const num = idx + 1;
        const ptX = lngToMercX(pt.longitude);
        const ptY = latToMercY(pt.latitude);
        const mx = mapX + ((ptX - minX) / (maxX - minX)) * mapW;
        const my = mapY + ((maxY - ptY) / (maxY - minY)) * mapH;

        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 7;
        ctx.shadowOffsetY = 2.5;

        ctx.beginPath();
        ctx.arc(mx, my, pinR, 0, Math.PI * 2);
        ctx.fillStyle = '#b81414';
        ctx.fill();

        ctx.lineWidth = points.length > 38 ? 2.8 : 3.5;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#ffffff';
        ctx.font = `900 ${pinFs}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(num), mx, my);
      });

      // 4. Columna Dreta: Índex de Pessebres
      const idxX = 1490;
      const idxY = 245;
      const idxW = 835;
      const idxH = 1335;

      ctx.fillStyle = '#fcf9f2';
      ctx.fillRect(idxX, idxY, idxW, idxH);
      ctx.strokeStyle = '#dcd3c4';
      ctx.lineWidth = 2;
      ctx.strokeRect(idxX, idxY, idxW, idxH);

      // Títol Índex
      ctx.fillStyle = '#7a1a12';
      ctx.font = '900 28px "Bodoni Moda", "Playfair Display", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(`ÍNDEX DE PESSEBRES (${points.length})`, idxX + idxW / 2, idxY + 42);

      ctx.strokeStyle = '#e0d0c4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(idxX + 25, idxY + 56);
      ctx.lineTo(idxX + idxW - 25, idxY + 56);
      ctx.stroke();

      const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

      // Caixa d'informació pràctica compacta a baix en 2 columnes (deixa +120px més d'espai per a l'índex)
      const infoH = 185;
      const infoY = idxY + idxH - 20 - infoH;
      const startListY = idxY + 70;
      const listAvailH = infoY - 14 - startListY;

      // Funció que trenca el text per línies assegurant que CAP paraula desbordi maxW
      function wrapPxStrict(text, maxW) {
        if (!text) return [''];
        const normalized = text.replace(/\s*\/\s*/g, ' / ');
        const rawWords = normalized.split(/\s+/);
        const words = [];
        // Si alguna paraula sola és més ampla que maxW, la partim amb guionet
        for (const w of rawWords) {
          if (ctx.measureText(w).width <= maxW || w.length <= 4) {
            words.push(w);
          } else {
            let chunk = '';
            for (const ch of w) {
              if (ctx.measureText(chunk + ch + '-').width > maxW && chunk.length >= 3) {
                words.push(chunk + '-');
                chunk = ch;
              } else {
                chunk += ch;
              }
            }
            if (chunk) words.push(chunk);
          }
        }

        const lines = [];
        let cur = '';
        for (const w of words) {
          const test = cur ? cur + ' ' + w : w;
          if (ctx.measureText(test).width <= maxW) {
            cur = test;
          } else {
            if (cur) lines.push(cur);
            cur = w;
          }
        }
        if (cur) lines.push(cur);
        return lines.length > 0 ? lines : [''];
      }

      // Trunca l'autor amb '…' si és més llarg que l'amplada de columna
      function fitSingleLinePx(text, maxW) {
        if (ctx.measureText(text).width <= maxW) return text;
        let s = text;
        while (s.length > 3 && ctx.measureText(s + '…').width > maxW) {
          s = s.slice(0, -1);
        }
        return s.trim() + '…';
      }

      if (points.length === 0) {
        ctx.fillStyle = '#7a6555';
        ctx.font = `italic 22px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Encara no hi ha pessebres publicats a la ruta.', idxX + idxW / 2, startListY + listAvailH / 2);
      } else {
        function buildLayout(numCols, fs) {
          const padXCol = 18;
          const colGap = 12;
          const colW = (idxW - padXCol * 2 - colGap * (numCols - 1)) / numCols;
          const badgeR = Math.max(8, Math.round(fs * 0.92));
          const textOffset = badgeR * 2 + 7;
          const maxTextW = colW - textOffset - 4;
          const lineH = Math.round(fs * 1.22);
          const authorFs = Math.max(7, Math.round(fs * 0.78));
          const authorH = authorFs + 3;
          const gap = Math.max(4, Math.round(fs * 0.55));

          let anyWordOverflow = false;
          const items = points.map(pt => {
            ctx.font = `bold ${fs}px ${FONT}`;
            const lines = wrapPxStrict(pt.name, maxTextW);
            for (const l of lines) {
              if (ctx.measureText(l).width > maxTextW + 2) anyWordOverflow = true;
            }
            const rawAuthor = `👤 ${pt.submitted_by || 'Organització'}`;
            ctx.font = `600 ${authorFs}px ${FONT}`;
            const authorLine = fitSingleLinePx(rawAuthor, maxTextW);

            const contentH = lines.length * lineH + authorH;
            const h = Math.max(contentH, badgeR * 2) + gap;
            return { pt, lines, authorLine, h };
          });

          // Repartició equilibrada per columnes sense superar listAvailH
          const totalH = items.reduce((s, it) => s + it.h, 0);
          const idealColH = totalH / numCols;
          const cols = Array.from({ length: numCols }, () => []);
          let cIdx = 0;
          let curColH = 0;

          items.forEach((it, idx) => {
            const remainingItems = items.length - idx;
            const remainingCols = numCols - cIdx;
            if (
              cIdx < numCols - 1 &&
              curColH > 0 &&
              (curColH + it.h > listAvailH || (curColH + it.h * 0.55 > idealColH && remainingItems >= remainingCols))
            ) {
              cIdx++;
              curColH = 0;
            }
            cols[cIdx].push(it);
            curColH += it.h;
          });

          const maxColH = Math.max(...cols.map(c => c.reduce((s, it) => s + it.h, 0)));
          const fits = !anyWordOverflow && maxColH <= listAvailH;
          return {
            numCols, fs, authorFs, padXCol, colGap, colW, badgeR, textOffset, maxTextW, lineH, authorH, cols, maxColH, fits
          };
        }

        // Prioritzem menys columnes (més amples i llegibles) quan hi ha pocs pessebres, i 3 columnes quan n'hi ha fins a 55
        const candidateCols = points.length <= 22 ? [2, 3] : (points.length <= 55 ? [3, 4] : [3, 4]);
        let layout = null;
        outer:
        for (const nc of candidateCols) {
          for (let fs = 15; fs >= 9; fs -= 0.5) {
            const l = buildLayout(nc, fs);
            if (l.fits) {
              layout = l;
              break outer;
            }
          }
        }
        if (!layout) {
          for (let fs = 11; fs >= 8; fs -= 0.5) {
            const l = buildLayout(4, fs);
            if (l.fits) { layout = l; break; }
          }
        }
        if (!layout) layout = buildLayout(4, 8);

        let num = 0;
        layout.cols.forEach((col, colIdx) => {
          const colX = idxX + layout.padXCol + colIdx * (layout.colW + layout.colGap);
          let itemY = startListY;

          col.forEach(({ lines, authorLine, h }) => {
            num++;
            const { fs, authorFs, badgeR, textOffset, lineH, colW } = layout;

            // Clip de seguretat per columna perquè cap text pugui envair la columna veïna
            ctx.save();
            ctx.beginPath();
            ctx.rect(colX - 2, itemY - 2, colW + 2, h + 2);
            ctx.clip();

            // Insígnia número (cercle vermell fosc)
            const badgeCenterY = itemY + badgeR;
            ctx.beginPath();
            ctx.arc(colX + badgeR, badgeCenterY, badgeR, 0, Math.PI * 2);
            ctx.fillStyle = '#7a1a12';
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.font = `900 ${Math.round(fs * 0.92)}px ${FONT}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(num), colX + badgeR, badgeCenterY);

            // Nom del pessebre
            ctx.fillStyle = '#2a1a14';
            ctx.font = `bold ${fs}px ${FONT}`;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            let curTextY = itemY;
            lines.forEach(line => {
              ctx.fillText(line, colX + textOffset, curTextY);
              curTextY += lineH;
            });

            // Subtítol autor a sota
            ctx.fillStyle = '#8c5338';
            ctx.font = `600 ${authorFs}px ${FONT}`;
            ctx.fillText(authorLine, colX + textOffset, curTextY + 1);

            ctx.restore();
            itemY += h;
          });
        });
      }

      // Caixa d'informació pràctica a baix (disseny net en 2 columnes)
      ctx.fillStyle = '#f3ebe0';
      ctx.fillRect(idxX + 20, infoY, idxW - 40, infoH);
      ctx.strokeStyle = '#c4b49e';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(idxX + 20, infoY, idxW - 40, infoH);

      ctx.fillStyle = '#522415';
      ctx.font = `900 19px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('ℹ️ INFORMACIÓ PRÀCTICA I NORMES DE LA RUTA', idxX + 36, infoY + 18);

      ctx.fillStyle = '#4a382c';
      ctx.font = `600 15px ${FONT}`;
      const infoLeft = [
        '• Ruta circular per Sant Feliu Sasserra.',
        '• Apte a peu, caminant o en BTT.',
        '• Porteu calçat de muntanya i aigua.',
        '• Respecteu els pessebres i l\'entorn.'
      ];
      const infoRight = [
        '• No deixeu deixalles als camins.',
        '• Tracks GPX al Wikiloc CE Bandolers.',
        '• Web: eloibertranscb.github.io/RUTA-PESSEBRES-2026',
        '• Emergències: truqueu al 112.'
      ];

      infoLeft.forEach((l, i) => {
        ctx.fillText(l, idxX + 36, infoY + 54 + i * 29);
      });
      infoRight.forEach((l, i) => {
        ctx.fillText(l, idxX + 410, infoY + 54 + i * 29);
      });

      // 5. Descarregar fitxer directe en PDF o Imatge
      const filename = `Ruta_Pessebres_2026_Sant_Feliu_Sasserra_${dateFile}`;

      if (window.jspdf && window.jspdf.jsPDF) {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        pdf.addImage(imgData, 'JPEG', 0, 0, 297, 210);
        pdf.save(`${filename}.pdf`);
        showToast('✅ PDF A4 oficial descarregat correctament!');
      } else {
        canvas.toBlob((blob) => {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${filename}.png`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          showToast('✅ Cartell i Mapa A4 descarregat!');
        }, 'image/png');
      }
    } catch (err) {
      console.error('Error generant document:', err);
      showToast('⚠️ Error al generar el document: ' + err.message);
    } finally {
      isExportingA4 = false;
      if (mapResult && mapResult.objUrl) {
        URL.revokeObjectURL(mapResult.objUrl);
      }
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<span>📄</span> Descarregar Mapa i Índex (A4)';
      }
    }
  };

  const btnDrawerPdf = document.getElementById('btn-drawer-pdf');
  if (btnDrawerPdf) {
    btnDrawerPdf.addEventListener('click', () => {
      window.exportA4Document();
    });
  }

  // A mòbil, per defecte l'índex comença plegat perquè es vegi el mapa
  if (window.innerWidth <= 768) {
    collapseIndexPanel();
  }

  // BANNER INFORMATIU QUAN ESTEM AL MODE DEMO (/demo o ?demo=1)
  if (window.IS_DEMO_MODE) {
    const demoBanner = document.createElement('div');
    demoBanner.className = 'demo-mode-floating-bar';
    const realUrl = window.location.pathname.toLowerCase().includes('/demo')
      ? '../index.html'
      : window.location.pathname;
    demoBanner.innerHTML = `
      <span class="demo-badge-label">🧪 <strong>MODE DEMO</strong> · 50 Pessebres · 200 Participants</span>
      <div class="demo-badge-actions">
        <button type="button" class="btn-demo-reset" id="btn-demo-reset" title="Restaurar les dades inicials de la demo">🔄 Reiniciar</button>
        <a href="${realUrl}" class="btn-demo-exit" title="Anar a la pàgina oficial en blanc">🌐 Web Real</a>
      </div>
    `;
    document.body.appendChild(demoBanner);

    const btnReset = document.getElementById('btn-demo-reset');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        window.db.resetDemoData();
        renderApprovedMarkers();
        renderUserProfile();
        renderRankingTable();
        updateTopStats();
        showToast('🔄 Dades de la Demo (50 pessebres i 200 participants) restaurades!');
      });
    }
  }

  // ENGEGAR EL MAPA I LES VISTES
  initMap();
  renderUserProfile();
  renderRankingTable();
});
