document.addEventListener('DOMContentLoaded', () => {
  /* ==========================================================================
     STATE MANAGEMENT
     ========================================================================== */
  const state = {
    theme: localStorage.getItem('theme') || 'dark',
    currentFilter: 'all',
    searchQuery: '',
    layout: 'grid',
    lightboxOpen: false,
    currentImageIndex: 0,
    cards: [] // Will be populated with DOM elements and metadata
  };

  /* ==========================================================================
     DOM ELEMENTS
     ========================================================================== */
  // Header & Theme
  const header = document.getElementById('site-header');
  const themeToggle = document.getElementById('btn-theme-toggle');
  
  // Gallery Elements
  const galleryGrid = document.getElementById('gallery-grid');
  const galleryCards = Array.from(document.querySelectorAll('.gallery-card'));
  const galleryEmpty = document.getElementById('gallery-empty');
  
  // Toolbar
  const searchInput = document.getElementById('search-input');
  const searchClear = document.getElementById('search-clear');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const btnGrid = document.getElementById('btn-grid');
  const btnMasonry = document.getElementById('btn-masonry');
  
  // Stats
  const visibleCountEl = document.getElementById('visible-count');
  const totalCountEl = document.getElementById('total-count');
  const statPhotosEl = document.getElementById('stat-photos');
  const statLikesEl = document.getElementById('stat-likes');
  const btnReset = document.getElementById('btn-reset');
  
  // Lightbox
  const lightbox = document.getElementById('lightbox');
  const lbClose = document.getElementById('lightbox-close');
  const lbPrev = document.getElementById('lightbox-prev');
  const lbNext = document.getElementById('lightbox-next');
  const lbImage = document.getElementById('lightbox-image');
  const lbLoader = document.getElementById('lightbox-loader');
  const lbTitle = document.getElementById('lightbox-title');
  const lbCategory = document.getElementById('lightbox-category');
  const lbLocation = document.getElementById('lightbox-location');
  const lbCounter = document.getElementById('lightbox-counter');
  const lbThumbs = document.getElementById('lightbox-thumbs');
  const lbFilterPills = document.querySelectorAll('.lightbox-filters .pill');

  // Back to top
  const btnBackTop = document.getElementById('btn-back-top');


  /* ==========================================================================
     INITIALIZATION
     ========================================================================== */
  function init() {
    // Apply theme
    applyTheme(state.theme);
    
    // Parse cards data
    state.cards = galleryCards.map((card, index) => {
      // update data-index attribute to match array index just in case
      card.dataset.index = index;
      
      return {
        element: card,
        index: index,
        category: card.dataset.category,
        title: card.dataset.title.toLowerCase(),
        location: card.dataset.location.toLowerCase(),
        tags: card.dataset.tags.toLowerCase(),
        likes: 0,
        visible: true,
        imgSrc: card.querySelector('img').src,
        imgAlt: card.querySelector('img').alt,
        originalTitle: card.dataset.title,
        originalLocation: card.dataset.location
      };
    });

    // Setup stats
    totalCountEl.textContent = state.cards.length;
    visibleCountEl.textContent = state.cards.length;
    statPhotosEl.textContent = state.cards.length;

    // Generate lightbox thumbnails
    generateThumbnails();

    // Attach event listeners
    attachEventListeners();
  }


  /* ==========================================================================
     EVENT LISTENERS
     ========================================================================== */
  function attachEventListeners() {
    // Scroll events
    window.addEventListener('scroll', handleScroll);

    // Theme toggle
    themeToggle.addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme(state.theme);
      localStorage.setItem('theme', state.theme);
    });

    // Layout toggle
    btnGrid.addEventListener('click', () => setLayout('grid'));
    btnMasonry.addEventListener('click', () => setLayout('masonry'));

    // Category filters
    filterBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        // Update active class
        filterBtns.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        
        // Update state & filter
        state.currentFilter = e.target.dataset.filter;
        applyFilters();
      });
    });

    // Search
    searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value.toLowerCase().trim();
      searchClear.style.display = state.searchQuery ? 'block' : 'none';
      applyFilters();
    });

    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      state.searchQuery = '';
      searchClear.style.display = 'none';
      searchInput.focus();
      applyFilters();
    });

    btnReset.addEventListener('click', () => {
      // Reset filter
      filterBtns.forEach(b => b.classList.remove('active'));
      document.getElementById('filter-all').classList.add('active');
      state.currentFilter = 'all';
      
      // Reset search
      searchInput.value = '';
      state.searchQuery = '';
      searchClear.style.display = 'none';
      
      applyFilters();
    });

    // Card interactions (Like & View)
    galleryGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.gallery-card');
      if (!card) return;
      
      const idx = parseInt(card.dataset.index, 10);

      // Handle Like button
      if (e.target.closest('.btn-like')) {
        toggleLike(idx);
        return;
      }

      // Handle View button or Card click
      if (e.target.closest('.btn-view') || e.target.closest('.card-media')) {
        openLightbox(idx);
      }
    });

    // Lightbox navigation
    lbClose.addEventListener('click', closeLightbox);
    document.getElementById('lightbox-backdrop').addEventListener('click', closeLightbox);
    
    lbPrev.addEventListener('click', showPrevImage);
    lbNext.addEventListener('click', showNextImage);

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (!state.lightboxOpen) return;
      
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') showPrevImage();
      if (e.key === 'ArrowRight') showNextImage();
    });

    // Lightbox Filters
    lbFilterPills.forEach(pill => {
      pill.addEventListener('click', (e) => {
        // Update active class
        lbFilterPills.forEach(p => p.classList.remove('active'));
        e.target.classList.add('active');
        
        // Apply CSS filter to image
        lbImage.style.filter = e.target.dataset.cssFilter;
      });
    });

    // Back to top
    btnBackTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }


  /* ==========================================================================
     CORE FUNCTIONS
     ========================================================================== */
  
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    themeToggle.innerHTML = theme === 'dark' 
      ? '<span class="theme-icon">🌙</span>' 
      : '<span class="theme-icon">☀️</span>';
  }

  function handleScroll() {
    // Header styling
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }

    // Back to top button
    if (window.scrollY > 500) {
      btnBackTop.style.opacity = '1';
      btnBackTop.style.pointerEvents = 'auto';
    } else {
      btnBackTop.style.opacity = '0';
      btnBackTop.style.pointerEvents = 'none';
    }
  }

  function setLayout(type) {
    state.layout = type;
    if (type === 'grid') {
      btnGrid.classList.add('active');
      btnMasonry.classList.remove('active');
      galleryGrid.classList.remove('layout-masonry');
    } else {
      btnGrid.classList.remove('active');
      btnMasonry.classList.add('active');
      galleryGrid.classList.add('layout-masonry');
    }
  }

  function toggleLike(index) {
    const cardData = state.cards[index];
    const cardEl = cardData.element;
    const likeBtn = cardEl.querySelector('.btn-like');
    const countEl = cardEl.querySelector('.like-count');
    
    if (likeBtn.classList.contains('liked')) {
      // Unlike
      likeBtn.classList.remove('liked');
      cardData.likes--;
    } else {
      // Like
      likeBtn.classList.add('liked');
      cardData.likes++;
      
      // Little animation
      likeBtn.style.transform = 'scale(1.3)';
      setTimeout(() => likeBtn.style.transform = '', 200);
    }
    
    countEl.textContent = cardData.likes;
    
    // Update total likes
    const totalLikes = state.cards.reduce((sum, card) => sum + card.likes, 0);
    statLikesEl.textContent = totalLikes;
  }

  function applyFilters() {
    let visibleCount = 0;

    state.cards.forEach(card => {
      // Check category
      const matchCategory = state.currentFilter === 'all' || card.category === state.currentFilter;
      
      // Check search query (title, location, tags)
      const q = state.searchQuery;
      const matchSearch = q === '' || 
                          card.title.includes(q) || 
                          card.location.includes(q) || 
                          card.tags.includes(q);

      // Apply visibility
      if (matchCategory && matchSearch) {
        card.element.classList.remove('hidden');
        card.visible = true;
        visibleCount++;
      } else {
        card.element.classList.add('hidden');
        card.visible = false;
      }
    });

    // Update stats
    visibleCountEl.textContent = visibleCount;

    // Show empty state if needed
    if (visibleCount === 0) {
      galleryEmpty.style.display = 'block';
    } else {
      galleryEmpty.style.display = 'none';
    }
  }


  /* ==========================================================================
     LIGHTBOX FUNCTIONS
     ========================================================================== */
  
  function getVisibleCards() {
    return state.cards.filter(card => card.visible);
  }

  function openLightbox(globalIndex) {
    state.lightboxOpen = true;
    lightbox.style.display = 'flex';
    document.body.style.overflow = 'hidden'; // Prevent background scrolling
    
    // Reset image filter
    lbFilterPills.forEach(p => p.classList.remove('active'));
    document.getElementById('pill-original').classList.add('active');
    lbImage.style.filter = 'none';
    
    updateLightboxContent(globalIndex);
    
    // Focus the lightbox for accessibility
    lightbox.focus();
  }

  function closeLightbox() {
    state.lightboxOpen = false;
    lightbox.style.display = 'none';
    document.body.style.overflow = ''; // Restore scrolling
  }

  function updateLightboxContent(globalIndex) {
    const card = state.cards[globalIndex];
    state.currentImageIndex = globalIndex;
    
    // Show loader
    lbLoader.classList.add('active');
    lbImage.style.opacity = '0';
    
    // Update image
    lbImage.onload = () => {
      lbLoader.classList.remove('active');
      lbImage.style.opacity = '1';
    };
    lbImage.src = card.imgSrc;
    lbImage.alt = card.imgAlt;
    
    // Update info
    lbTitle.textContent = card.originalTitle;
    lbCategory.textContent = card.category;
    lbLocation.textContent = card.originalLocation;
    
    // Update counter based on visible cards
    const visibleCards = getVisibleCards();
    const visibleIndex = visibleCards.findIndex(c => c.index === globalIndex);
    
    if (visibleIndex !== -1) {
      lbCounter.textContent = `${visibleIndex + 1} / ${visibleCards.length}`;
      
      // Manage nav buttons visibility
      lbPrev.style.display = visibleCards.length > 1 ? 'flex' : 'none';
      lbNext.style.display = visibleCards.length > 1 ? 'flex' : 'none';
    }
    
    updateThumbnailsActiveState(globalIndex);
  }

  function showNextImage() {
    const visibleCards = getVisibleCards();
    if (visibleCards.length <= 1) return;
    
    const currentIndex = visibleCards.findIndex(c => c.index === state.currentImageIndex);
    let nextIndex = currentIndex + 1;
    
    // Loop around
    if (nextIndex >= visibleCards.length) nextIndex = 0;
    
    updateLightboxContent(visibleCards[nextIndex].index);
  }

  function showPrevImage() {
    const visibleCards = getVisibleCards();
    if (visibleCards.length <= 1) return;
    
    const currentIndex = visibleCards.findIndex(c => c.index === state.currentImageIndex);
    let prevIndex = currentIndex - 1;
    
    // Loop around
    if (prevIndex < 0) prevIndex = visibleCards.length - 1;
    
    updateLightboxContent(visibleCards[prevIndex].index);
  }

  function generateThumbnails() {
    lbThumbs.innerHTML = '';
    
    state.cards.forEach(card => {
      const thumb = document.createElement('div');
      thumb.className = 'thumb-item';
      thumb.dataset.index = card.index;
      thumb.setAttribute('role', 'listitem');
      
      const img = document.createElement('img');
      img.src = card.imgSrc;
      img.alt = `Thumbnail for ${card.originalTitle}`;
      img.loading = 'lazy';
      
      thumb.appendChild(img);
      
      thumb.addEventListener('click', () => {
        // If clicking a hidden image from thumbs, we might want to reset filters
        // but for now let's just show it
        updateLightboxContent(card.index);
      });
      
      lbThumbs.appendChild(thumb);
    });
  }

  function updateThumbnailsActiveState(activeIndex) {
    const thumbs = Array.from(lbThumbs.children);
    
    thumbs.forEach(thumb => {
      if (parseInt(thumb.dataset.index, 10) === activeIndex) {
        thumb.classList.add('active');
        // Scroll thumbnail into view
        thumb.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      } else {
        thumb.classList.remove('active');
      }
      
      // Also update visibility of thumbs based on current gallery filters
      const cardState = state.cards[parseInt(thumb.dataset.index, 10)];
      thumb.style.display = cardState.visible ? 'block' : 'none';
    });
  }

  // Run initialization
  init();
});
