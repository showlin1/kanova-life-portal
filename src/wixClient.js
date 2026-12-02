// Wix Client for Kanova Life Course Booking Portal
const WIX_CONFIG = {
  clientId: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_WIX_CLIENT_ID) || '0e26fa75-841f-440d-8472-c6cec7ef4ec5',
  siteId: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_WIX_SITE_ID) || 'e8d91b1e-743d-465b-852d-c4b3a038efcc',
  apiBase: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_WIX_API_BASE) || 'https://www.wixapis.com'
};

// Mapping of Course IDs / Slugs / Aliases to Wix Stores Catalog V3 Product IDs
const COURSE_STORE_PRODUCT_MAP = {
  // 1. Intermediate First Aid Courses
  'c-ifa-blended': '4ab777c8-1adc-400e-a2ff-9c9dbebab5df',
  'intermediate-first-aid-cpr-aed-level-c-blended': '4ab777c8-1adc-400e-a2ff-9c9dbebab5df',
  'c2': '4ab777c8-1adc-400e-a2ff-9c9dbebab5df',

  'c-ifa-recert': 'cf13bfb6-e4d9-4604-b35c-9f63e849c110',
  'intermediate-first-aid-cpr-aed-level-c-recertification': 'cf13bfb6-e4d9-4604-b35c-9f63e849c110',
  'c1': 'cf13bfb6-e4d9-4604-b35c-9f63e849c110',

  'c-ifa-2day': 'f87d652b-d666-4999-9131-f7fbca9adb9c',
  'intermediate-first-aid-cpr-aed-level-c-2-day': 'f87d652b-d666-4999-9131-f7fbca9adb9c',
  'c3': 'f87d652b-d666-4999-9131-f7fbca9adb9c',

  // 2. Basic First Aid Courses
  'c-bfa-blended': '29234d10-a0a4-4045-9197-5d53bf196718',
  'basic-first-aid-cpr-aed-level-c-blended': '29234d10-a0a4-4045-9197-5d53bf196718',
  'c5': '29234d10-a0a4-4045-9197-5d53bf196718',

  'c-bfa-1day': 'dfdc8415-2b47-4e71-9a60-b4bf503c4536',
  'basic-first-aid-cpr-aed-level-c-1-day': 'dfdc8415-2b47-4e71-9a60-b4bf503c4536',
  'c4': 'dfdc8415-2b47-4e71-9a60-b4bf503c4536',

  // 3. CPR Courses
  'c-cpr-blended': 'e0ce4fd5-462d-4827-bc77-eba9dbb3bebb',
  'cpr-aed-level-c-blended': 'e0ce4fd5-462d-4827-bc77-eba9dbb3bebb',

  'c-cpr-recert': '11da034d-3462-4c69-8901-2d36451d6f40',
  'cpr-aed-level-c-recertification': '11da034d-3462-4c69-8901-2d36451d6f40',

  // 4. Basic Life Support (BLS)
  'c-bls-hcp': '419f41f1-dbdb-41f1-b648-1fef638ffa85',
  'basic-life-support-cpr-hcp': '419f41f1-dbdb-41f1-b648-1fef638ffa85',

  'c-bls-recert': 'fd02c002-e990-4d02-b0c6-21a70240cb69',
  'basic-life-support-cpr-hcp-recertification': 'fd02c002-e990-4d02-b0c6-21a70240cb69',

  // 5. Marine First Aid Courses
  'c-marine-2day': '0d500ce9-0501-48fe-923e-fed246f43bf5',
  'marine-basic-first-aid-cpr-aed-level-c-2-day': '0d500ce9-0501-48fe-923e-fed246f43bf5',
  'c7': '0d500ce9-0501-48fe-923e-fed246f43bf5',

  // 6. Mask Fit Testing
  'c-mask-n95': 'f1c91699-e203-4b63-91da-26374473d9ec',
  'n95-mask-fit-testing-qualitative': 'f1c91699-e203-4b63-91da-26374473d9ec',

  'c-mask-halfface': '4bd01d44-f3f9-44d8-a9c6-53f41fcf0e07',
  'half-face-respirator-fit-testing-qualitative': '4bd01d44-f3f9-44d8-a9c6-53f41fcf0e07',

  'c-mask-fullface': 'da484b19-30af-4dc6-a04a-1584e9ab3c62',
  'full-face-respirator-fit-testing-qualitative': 'da484b19-30af-4dc6-a04a-1584e9ab3c62',

  // 7. Child Care First Aid
  'c-childcare-2day': '63d42cc4-9393-4f11-86e3-b733ccffd3a2',
  'standard-child-care-first-aid-cpr-aed-level-b-2-day': '63d42cc4-9393-4f11-86e3-b733ccffd3a2',
  'c6': '63d42cc4-9393-4f11-86e3-b733ccffd3a2'
};

class WixClient {
  constructor() {
    this.token = null;
  }

  async getToken() {
    const now = Date.now();
    const cached = sessionStorage.getItem('wix_access_token');
    const cachedExp = parseInt(sessionStorage.getItem('wix_token_exp') || '0', 10);
    if (cached && cachedExp > now + 60000) {
      this.token = cached;
      return cached;
    }

    try {
      const res = await fetch(`${WIX_CONFIG.apiBase}/oauth2/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: WIX_CONFIG.clientId,
          grantType: 'anonymous'
        })
      });
      const data = await res.json();
      if (data.access_token) {
        this.token = data.access_token;
        const expiresAt = now + ((data.expires_in || 14400) * 1000);
        sessionStorage.setItem('wix_access_token', this.token);
        sessionStorage.setItem('wix_token_exp', expiresAt.toString());
        return this.token;
      }
      throw new Error('Failed to get Wix token');
    } catch (e) {
      console.warn('Wix OAuth token fetch failed, using fallback', e);
      return this.token || 'anonymous';
    }
  }

  async fetchApi(endpoint, options = {}) {
    const token = await this.getToken();
    const authHeader = (token && token.startsWith('Bearer ')) || token === 'anonymous' ? token : `Bearer ${token}`;
    const headers = {
      'Authorization': authHeader,
      'Content-Type': 'application/json',
      'wix-site-id': WIX_CONFIG.siteId,
      ...(options.headers || {})
    };
    return fetch(`${WIX_CONFIG.apiBase}${endpoint}`, {
      ...options,
      headers
    });
  }

  resolveImageUrl(img, fallback = '/images/course-1.jpg') {
    if (!img) return fallback;
    if (typeof img === 'string') {
      if (img.startsWith('http://') || img.startsWith('https://')) return img;
      if (img.startsWith('wix:image://v1/')) {
        const parts = img.replace('wix:image://v1/', '').split('/');
        const fileId = parts[0];
        return `https://static.wixstatic.com/media/${fileId}`;
      }
      if (img.startsWith('/')) return img;
    }
    if (typeof img === 'object' && img.url) return img.url;
    return fallback;
  }

  // --- COURSES ---
  async getCourses() {
    try {
      const res = await this.fetchApi('/wix-data/v2/items/query', {
        method: 'POST',
        body: JSON.stringify({
          dataCollectionId: 'Courses',
          query: {
            paging: { limit: 100 }
          }
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.dataItems && data.dataItems.length > 0) {
          return data.dataItems.map(item => {
            const d = item.data || {};
            const rawImg = d.image || d.imageUrl;
            const isRecert = ((d.title || d.name || '').toLowerCase().includes('recert')) ||
                             ((item.id || '').toLowerCase().includes('recert'));
            const defaultPrereq = isRecert
              ? 'Must hold a current, unexpired Canadian Red Cross certification on the date of training.'
              : 'None.';
            return {
              id: item.id,
              _id: item.id,
              ...d,
              prerequisites: d.prerequisites || defaultPrereq,
              image: d.image,
              imageUrl: this.resolveImageUrl(rawImg, '/images/course-1.jpg')
            };
          });
        }
      }
      return this.getDefaultCourses();
    } catch (e) {
      console.warn('Error fetching courses from Wix CMS, using default catalog:', e);
      return this.getDefaultCourses();
    }
  }

  async addCourse(courseData) {
    const res = await this.fetchApi('/wix-data/v2/items', {
      method: 'POST',
      body: JSON.stringify({
        dataCollectionId: 'Courses',
        dataItem: { data: courseData }
      })
    });
    const result = await res.json();
    return result.dataItem;
  }

  async updateCourse(id, courseData) {
    const res = await this.fetchApi(`/wix-data/v2/items/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        dataCollectionId: 'Courses',
        dataItem: { data: courseData }
      })
    });
    return res.json();
  }

  async deleteCourse(id) {
    const res = await this.fetchApi(`/wix-data/v2/items/${id}?dataCollectionId=Courses`, {
      method: 'DELETE'
    });
    return res.status === 200;
  }

  // --- COUPONS ---
  async getCoupons() {
    const defaultCoupons = [
      { id: 'c-kanova15', code: 'KANOVA15', discountType: 'PERCENT', discountValue: 10, active: true, description: '10% off any course booking' },
      { id: 'c-save25', code: 'SAVE25', discountType: 'FIXED', discountValue: 25, minAmount: 100, active: true, description: '$25 off certification courses' }
    ];
    try {
      const res = await this.fetchApi('/wix-data/v2/items/query', {
        method: 'POST',
        body: JSON.stringify({
          dataCollectionId: 'Coupons',
          query: { paging: { limit: 50 } }
        })
      });
      const data = await res.json().catch(() => ({}));
      if (data.dataItems && Array.isArray(data.dataItems) && data.dataItems.length > 0) {
        return data.dataItems.map(item => ({
          id: item.id,
          ...item.data
        }));
      }
      return defaultCoupons;
    } catch (e) {
      console.error('Error fetching coupons:', e);
      return defaultCoupons;
    }
  }

  async addCoupon(couponData) {
    const res = await this.fetchApi('/wix-data/v2/items', {
      method: 'POST',
      body: JSON.stringify({
        dataCollectionId: 'Coupons',
        dataItem: { data: couponData }
      })
    });
    return res.json();
  }

  async deleteCoupon(id) {
    const res = await this.fetchApi(`/wix-data/v2/items/${id}?dataCollectionId=Coupons`, {
      method: 'DELETE'
    });
    return res.status === 200;
  }

  async updateCoupon(id, couponData) {
    const res = await this.fetchApi(`/wix-data/v2/items/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        dataCollectionId: 'Coupons',
        dataItem: { id, data: couponData }
      })
    });
    return res.json();
  }

  resolveStoreProductId(courseOrId) {
    if (!courseOrId) return '4ab777c8-1adc-400e-a2ff-9c9dbebab5df';
    if (typeof courseOrId === 'string') {
      const clean = courseOrId.trim().toLowerCase();
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(courseOrId.trim())) {
        return courseOrId.trim();
      }
      if (COURSE_STORE_PRODUCT_MAP[clean]) return COURSE_STORE_PRODUCT_MAP[clean];
      if (COURSE_STORE_PRODUCT_MAP[courseOrId]) return COURSE_STORE_PRODUCT_MAP[courseOrId];
      for (const [k, v] of Object.entries(COURSE_STORE_PRODUCT_MAP)) {
        if (clean.includes(k) || k.includes(clean)) return v;
      }
      return '4ab777c8-1adc-400e-a2ff-9c9dbebab5df';
    }

    const id = (courseOrId.id || courseOrId._id || '').toLowerCase();
    const slug = (courseOrId.slug || '').toLowerCase();
    const aliasId = (courseOrId.aliasId || '').toLowerCase();
    const title = (courseOrId.title || courseOrId.name || '').toLowerCase();

    if (id && COURSE_STORE_PRODUCT_MAP[id]) return COURSE_STORE_PRODUCT_MAP[id];
    if (slug && COURSE_STORE_PRODUCT_MAP[slug]) return COURSE_STORE_PRODUCT_MAP[slug];
    if (aliasId && COURSE_STORE_PRODUCT_MAP[aliasId]) return COURSE_STORE_PRODUCT_MAP[aliasId];

    for (const [k, v] of Object.entries(COURSE_STORE_PRODUCT_MAP)) {
      if (k === id || k === slug || (title && (title.includes(k) || k.includes(title)))) {
        return v;
      }
    }
    return '4ab777c8-1adc-400e-a2ff-9c9dbebab5df';
  }

  async validateCoupon(code, coursePrice = 0, course = null) {
    if (!code || !code.trim()) {
      return { valid: false, message: 'Please enter a coupon code' };
    }
    const cleanCode = code.trim().toUpperCase();
    const storeProductId = this.resolveStoreProductId(course);

    try {
      // 1. Create a live visitor-owned cart referencing the Wix Stores Catalog V3 item
      const cartRes = await this.fetchApi('/ecom/v2/carts', {
        method: 'POST',
        body: JSON.stringify({
          catalogItems: [
            {
              catalogReference: {
                appId: '215238eb-22a5-4c36-9e7b-e7c08025e04e', // Wix Stores Catalog
                catalogItemId: storeProductId
              },
              quantity: 1
            }
          ]
        })
      });
      const cartData = await cartRes.json().catch(() => ({}));
      if (!cartRes.ok || !cartData?.cart?.id) {
        throw new Error(cartData?.message || 'Failed to initialize cart for coupon validation');
      }

      const cartId = cartData.cart.id;

      // 2. Validate dynamically against Wix Discounts & Coupons engine
      const couponRes = await this.fetchApi(`/ecom/v2/carts/${cartId}/add-coupon`, {
        method: 'POST',
        body: JSON.stringify({
          coupon: { code: cleanCode }
        })
      });
      const couponData = await couponRes.json().catch(() => ({}));

      if (!couponRes.ok || !couponData?.cart) {
        const errMsg = couponData?.details?.applicationError?.description || couponData?.message || `Invalid coupon code: "${cleanCode}"`;
        return {
          valid: false,
          code: cleanCode,
          message: errMsg
        };
      }

      // 3. Extract exact discount calculations returned directly from Wix eCommerce backend
      const updatedCart = couponData.cart;
      let discountAmount = 0;
      let couponName = cleanCode;

      if (updatedCart.tcAppliedDiscounts && updatedCart.tcAppliedDiscounts.length > 0) {
        const applied = updatedCart.tcAppliedDiscounts[0];
        if (applied.coupon?.amount?.amount) {
          discountAmount = parseFloat(applied.coupon.amount.amount) || 0;
        }
        if (applied.coupon?.name) {
          couponName = applied.coupon.name;
        }
      } else if (updatedCart.lineItems?.[0]?.discounts?.[0]?.amountOff?.amount) {
        discountAmount = parseFloat(updatedCart.lineItems[0].discounts[0].amountOff.amount) || 0;
      }

      const origPrice = Number(coursePrice) || parseFloat(updatedCart.lineItems?.[0]?.pricing?.breakdown?.fullPrice?.amount) || 145;
      if (discountAmount <= 0 && updatedCart.subtotal?.amount) {
        const subtotal = parseFloat(updatedCart.subtotal.amount) || 0;
        if (origPrice > subtotal) {
          discountAmount = origPrice - subtotal;
        }
      }

      const finalPrice = Math.max(0, origPrice - discountAmount);

      return {
        valid: true,
        code: cleanCode,
        couponName,
        discount: discountAmount,
        finalPrice,
        cartId,
        message: `Coupon "${cleanCode}" applied! You saved $${discountAmount.toFixed(2)}.`
      };
    } catch (err) {
      console.warn('Wix native coupon validation error:', err);
      return {
        valid: false,
        code: cleanCode,
        message: err.message || `Unable to validate coupon "${cleanCode}".`
      };
    }
  }

  // --- BOOKINGS ---
  async createBooking(bookingData) {
    const res = await this.fetchApi('/wix-data/v2/items', {
      method: 'POST',
      body: JSON.stringify({
        dataCollectionId: 'Bookings',
        dataItem: { data: bookingData }
      })
    });
    return res.json();
  }

  // --- WIX PAYMENTS & CHECKOUT ---
  async createWixCheckout(checkoutDetails) {
    const {
      courseId,
      course,
      title,
      sessionDate,
      city,
      venue,
      studentName,
      studentEmail,
      studentPhone,
      couponCode,
      existingCartId
    } = checkoutDetails;

    const storeProductId = this.resolveStoreProductId(course || courseId);
    if (!storeProductId) {
      throw new Error('Selected course is missing a valid catalog ID.');
    }

    const noteParts = [
      title ? `Course: ${title}` : '',
      sessionDate ? `Session: ${sessionDate}` : '',
      venue || city ? `Location: ${[venue, city].filter(Boolean).join(', ')}` : '',
      studentName ? `Student: ${studentName}` : ''
    ].filter(Boolean);
    const noteText = (checkoutDetails.customNote && String(checkoutDetails.customNote).trim())
      ? String(checkoutDetails.customNote).trim()
      : noteParts.join(' | ');

    let cartId = existingCartId;

    // 1. If no pre-validated cart exists, create a new one with the Wix Stores item
    if (!cartId) {
      const cartRes = await this.fetchApi('/ecom/v2/carts', {
        method: 'POST',
        body: JSON.stringify({
          catalogItems: [
            {
              catalogReference: {
                appId: '215238eb-22a5-4c36-9e7b-e7c08025e04e', // Wix Stores Catalog
                catalogItemId: storeProductId
              },
              quantity: 1
            }
          ],
          ...(noteText ? { note: noteText } : {})
        })
      });

      const cartData = await cartRes.json().catch(() => ({}));
      if (!cartRes.ok || !cartData?.cart?.id) {
        const errMsg = cartData?.message || cartData?.details?.applicationError?.description || `Failed to create Wix checkout cart (${cartRes.status})`;
        throw new Error(errMsg);
      }
      cartId = cartData.cart.id;

      // 2. If coupon code was supplied, apply it dynamically to the cart
      if (couponCode && couponCode.trim()) {
        try {
          await this.fetchApi(`/ecom/v2/carts/${cartId}/add-coupon`, {
            method: 'POST',
            body: JSON.stringify({
              coupon: { code: couponCode.trim().toUpperCase() }
            })
          });
        } catch (couponErr) {
          console.warn('Wix Cart coupon application note:', couponErr);
        }
      }
    }

    // 3. Attach student contact info and course details note to cart
    try {
      const cleanName = (studentName || '').trim();
      const [firstName, ...restName] = cleanName ? cleanName.split(/\s+/) : [];
      const lastName = restName.join(' ');
      const customerInfo = {
        ...(firstName ? { firstName } : {}),
        ...(lastName ? { lastName } : {}),
        ...(studentEmail ? { email: studentEmail.trim() } : {}),
        ...(studentPhone ? { phone: studentPhone.trim() } : {})
      };
      if (Object.keys(customerInfo).length > 0 || noteText) {
        await this.fetchApi(`/ecom/v2/carts/${cartId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            cart: {
              ...(Object.keys(customerInfo).length > 0 ? { customerInfo } : {}),
              ...(noteText ? { note: noteText } : {})
            }
          })
        });
      }
    } catch (patchErr) {
      console.warn('Wix Cart customerInfo update warning:', patchErr);
    }

    // 4. Generate official Wix Headless hosted checkout Redirect Session URL
    const origin = (typeof window !== 'undefined' && window.location && window.location.origin)
      ? window.location.origin
      : 'https://headless-zoxjvmdldqa-cmsscaleup-140a.wix-site-host.com';

    const redirectRes = await this.fetchApi('/_api/redirects-api/v1/redirect-session', {
      method: 'POST',
      body: JSON.stringify({
        ecomCheckout: { checkoutId: cartId },
        callbacks: {
          postFlowUrl: `${origin}/#/book`,
          thankYouPageUrl: `${origin}/?paymentStatus=success#/book`
        }
      })
    });

    const redirectData = await redirectRes.json().catch(() => ({}));
    const checkoutUrl = redirectData?.redirectSession?.fullUrl;
    if (!redirectRes.ok || !checkoutUrl) {
      const errMsg = redirectData?.message || `Failed to create Wix checkout redirect session (${redirectRes.status})`;
      throw new Error(errMsg);
    }

    return {
      checkoutId: cartId,
      checkoutUrl
    };
  }

  async createPaymentLink(paymentDetails) {
    const res = await this.createWixCheckout(paymentDetails);
    return {
      paymentLink: {
        id: res.checkoutId,
        url: res.checkoutUrl,
        links: { url: { url: res.checkoutUrl } }
      }
    };
  }

  async getBookings() {
    try {
      const res = await this.fetchApi('/wix-data/v2/items/query', {
        method: 'POST',
        body: JSON.stringify({
          dataCollectionId: 'Bookings',
          query: {
            paging: { limit: 100 }
          }
        })
      });
      const data = await res.json();
      if (data.dataItems) {
        return data.dataItems.map(item => ({
          id: item.id,
          ...item.data
        }));
      }
      return [];
    } catch (e) {
      console.error('Error fetching bookings:', e);
      return [];
    }
  }

  // --- BLOGS ---
  async getBlogs() {
    try {
      const res = await this.fetchApi('/wix-data/v2/items/query', {
        method: 'POST',
        body: JSON.stringify({
          dataCollectionId: 'Blogs',
          query: {
            paging: { limit: 50 }
          }
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.dataItems && data.dataItems.length > 0) {
          return data.dataItems.map(item => ({
            id: item.id,
            ...item.data
          }));
        }
      }
      return this.getDefaultBlogs();
    } catch (e) {
      console.warn('Error fetching blogs from Wix CMS, using default list:', e);
      return this.getDefaultBlogs();
    }
  }

  // --- LOCATIONS CMS ---
  async getLocations() {
    try {
      const res = await this.fetchApi('/wix-data/v2/items/query', {
        method: 'POST',
        body: JSON.stringify({
          dataCollectionId: 'Locations',
          query: {
            sort: [{ fieldName: 'order', order: 'ASC' }],
            paging: { limit: 100 }
          }
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.dataItems && data.dataItems.length > 0) {
          return data.dataItems.map(item => ({
            id: item.id,
            ...item.data
          }));
        }
      }
      return this.getDefaultLocations();
    } catch (e) {
      console.warn('Error fetching locations from Wix CMS:', e);
      return this.getDefaultLocations();
    }
  }

  async addLocation(locData) {
    const res = await this.fetchApi('/wix-data/v2/items', {
      method: 'POST',
      body: JSON.stringify({
        dataCollectionId: 'Locations',
        dataItem: { data: locData }
      })
    });
    return res.json();
  }

  async updateLocation(id, locData) {
    const res = await this.fetchApi(`/wix-data/v2/items/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        dataCollectionId: 'Locations',
        dataItem: { data: locData }
      })
    });
    return res.json();
  }

  async deleteLocation(id) {
    const res = await this.fetchApi(`/wix-data/v2/items/${id}?dataCollectionId=Locations`, {
      method: 'DELETE'
    });
    return res.status === 200;
  }

  getDefaultLocations() {
    return [
      { id: "loc-1", city: "Thunder Bay", venue: "Current River Community Centre", address: "450 Dewe Avenue, Thunder Bay", description: "Main headquarters and primary regular training location.", order: 1 },
      { id: "loc-2", city: "Thunder Bay", venue: "Vickers Heights Community Centre", address: "107 Broadway Avenue, Thunder Bay", description: "Accessible south-end training facility.", order: 2 },
      { id: "loc-3", city: "Thunder Bay", venue: "West Thunder Community Centre", address: "915 Edward St S, Thunder Bay", description: "Spacious training hall with ample parking.", order: 3 },
      { id: "loc-4", city: "Thunder Bay", venue: "North End Community Centre", address: "954 Huron Ave, Thunder Bay", description: "North-end community center venue.", order: 4 },
      { id: "loc-5", city: "Nipigon", venue: "Nipigon Community Centre", address: "138 Wadsworth Dr, Nipigon, ON", description: "Serving the Township of Nipigon and Red Rock communities.", order: 5 },
      { id: "loc-6", city: "Terrace Bay", venue: "Terrace Bay Community Centre", address: "1 Selkirk Ave, Terrace Bay, ON", description: "Serving North Shore businesses and residents.", order: 6 }
    ];
  }

  getGroupedLocations(locs = null) {
    const list = locs && locs.length ? locs : this.getDefaultLocations();
    const grouped = {};
    list.forEach(item => {
      const c = item.city || 'Thunder Bay';
      if (!grouped[c]) grouped[c] = [];
      grouped[c].push(item);
    });
    return grouped;
  }

  // --- HOME HIGHLIGHTS CMS ---
  async getHomeHighlights() {
    try {
      const res = await this.fetchApi('/wix-data/v2/items/query', {
        method: 'POST',
        body: JSON.stringify({
          dataCollectionId: 'HomeHighlights',
          query: {
            sort: [{ fieldName: 'order', order: 'ASC' }],
            paging: { limit: 50 }
          }
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.dataItems && data.dataItems.length > 0) {
          return data.dataItems.map(item => ({
            id: item.id,
            ...item.data,
            imageUrl: this.resolveImageUrl(item.data.imageUrl || item.data.image, 'https://static.wixstatic.com/media/2c3d7b_39839bc5388e4600b74859f9a2c7f3a1~mv2.jpg')
          }));
        }
      }
      return this.getDefaultHomeHighlights();
    } catch (e) {
      console.warn('Error fetching home highlights from Wix CMS:', e);
      return this.getDefaultHomeHighlights();
    }
  }

  getDefaultHomeHighlights() {
    return [
      { id: "hh-1", title: "Canadian Red Cross Certified", description: "Earn an Intermediate First Aid certification recognized across Canada by employers and colleges.", imageUrl: "https://static.wixstatic.com/media/2c3d7b_39839bc5388e4600b74859f9a2c7f3a1~mv2.jpg", order: 1 },
      { id: "hh-2", title: "WSIB-Compliant Training", description: "Meet Ontario workplace health and safety legislative training requirements with confidence.", imageUrl: "https://static.wixstatic.com/media/2c3d7b_82a57891a9bf4c1f938f772967e22bbc~mv2.jpg", order: 2 },
      { id: "hh-3", title: "Flexible Learning Options", description: "Choose in-class or blended learning options to fit demanding work and personal schedules.", imageUrl: "https://static.wixstatic.com/media/81bfa3_b1e1da981c734076a2c8305733190a61~mv2.png", order: 3 },
      { id: "hh-4", title: "3-Year Certification Validity", description: "Intermediate First Aid and CPR Level C certifications remain valid for up to three years.", imageUrl: "https://static.wixstatic.com/media/2c3d7b_da911de336714a9cb0e32d5b2cec49b3~mv2.jpg", order: 4 },
      { id: "hh-5", title: "Recertification Available", description: "Keep your certification active with a one-day recertification course at a discounted rate.", imageUrl: "https://static.wixstatic.com/media/2c3d7b_f0327b6872624c5bbb9b7e00a185e1c4~mv2.jpg", order: 5 },
      { id: "hh-6", title: "Experienced Instructors", description: "Learn from certified instructors who keep training interactive, practical, and supportive.", imageUrl: "https://static.wixstatic.com/media/2c3d7b_fa9106025dc2418188e9f01cf93c78c4~mv2.jpg", order: 6 }
    ];
  }

  // --- FAQS CMS ---
  async getFAQs() {
    try {
      const res = await this.fetchApi('/wix-data/v2/items/query', {
        method: 'POST',
        body: JSON.stringify({
          dataCollectionId: 'FAQs',
          query: {
            sort: [{ fieldName: 'order', order: 'ASC' }],
            paging: { limit: 100 }
          }
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.dataItems && data.dataItems.length > 0) {
          return data.dataItems.map(item => ({
            id: item.id,
            q: item.data.question || item.data.q,
            a: item.data.answer || item.data.a,
            ...item.data
          }));
        }
      }
      return this.getDefaultFAQs();
    } catch (e) {
      console.warn('Error fetching FAQs from Wix CMS:', e);
      return this.getDefaultFAQs();
    }
  }

  getDefaultFAQs() {
    return [
      { id: "faq-1", q: "What is your booking policy?", a: "Registrations for our courses may be placed at any time, based on availability shown on our website. Course registrations and purchases are strictly non-refundable, but we understand that plans can change, so we offer flexible options for rescheduling or transferring your booking. If you need to change your booking, we're happy to reschedule you to another convenient date or provide a course credit, provided you give us at least 48 hours' notice before your scheduled training. Course credits do not expire and may be transferred to another individual or course. 48 hours' notice or more — No fee to reschedule, or you may choose to receive a course credit. Less than 48 hours' notice — A rescheduling fee of 50% of your course fee applies. Same-day cancellation or missed course — Your seat is forfeited and the course must be rebooked at the regular course fee.", order: 1 },
      { id: "faq-2", q: "Are your courses WSIB approved?", a: "Yes, all our courses are WSIB-approved and meet the requirements for workplace safety standards in Ontario.", order: 2 },
      { id: "faq-3", q: "Which course should I take?", a: "For workplace requirements, we recommend Standard First Aid with CPR/AED Level C. If you only need foundational life-saving skills, Emergency First Aid is a great 1-day option. For healthcare providers, Basic Life Support (BLS) is required.", order: 3 },
      { id: "faq-4", q: "Which payment methods do you accept?", a: "We accept online payments through our website using major credit cards such as Visa, MasterCard, and American Express. Payments are processed securely to ensure your information is protected.", order: 4 },
      { id: "faq-5", q: "I'm running late for my class. Can I still attend?", a: "If you're running late, please contact us as soon as possible. We will do our best to accommodate you, but arriving on time ensures you don't miss important parts of the training.", order: 5 },
      { id: "faq-6", q: "Can I take a Recertification course?", a: "Yes, we offer Recertification courses for those who need to renew their certification. Please ensure your current certification is still valid before enrolling.", order: 6 },
      { id: "faq-7", q: "Are these courses recognized nationwide?", a: "Yes, our courses are recognized across Canada and meet national standards for first aid training. This ensures that your certification is valid wherever you go.", order: 7 },
      { id: "faq-8", q: "Are all of your classes confirmed?", a: "Classes are confirmed once the minimum number of participants is met. You will receive a confirmation email once your class is confirmed.", order: 8 },
      { id: "faq-9", q: "How do I book a group training?", a: "To book a group training, please contact us directly. We offer flexible options for corporate and group bookings, including on-site training at your location.", order: 9 },
      { id: "faq-10", q: "I've completed my training, when will I get my certificate?", a: "Certificates are typically issued within 48 hours of completing your training. You will receive an email with a digital copy, and a printed version can be requested if needed.", order: 10 },
      { id: "faq-11", q: "Can I bring someone else with me to class?", a: "Yes, you can bring someone else with me to class, but they must also register for the course in advance to ensure a spot is reserved for them.", order: 11 },
      { id: "faq-12", q: "Should I confirm with my employer or school before registering?", a: "Yes. We are happy to suggest a level based on your role, but the final requirement is set by your employer, regulatory college, or school program coordinator. Confirm with them before you register so you take the right course the first time.", order: 12 }
    ];
  }

  // --- FOOTER CMS ---
  async getFooterContent() {
    try {
      const res = await this.fetchApi('/wix-data/v2/items/query', {
        method: 'POST',
        body: JSON.stringify({
          dataCollectionId: 'Footer',
          query: {
            sort: [{ fieldName: 'order', order: 'ASC' }],
            paging: { limit: 100 }
          }
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.dataItems && data.dataItems.length > 0) {
          const items = data.dataItems.map(item => ({ id: item.id, ...(item.data || {}) }));
          const norm = (s) => (s || '').trim().toLowerCase().replace(/\s+/g, '_');
          const bySection = (sec) => items.filter(i => norm(i.section) === sec);
          const brandItem = bySection('brand')[0] || null;
          const locationsItem = bySection('locations')[0] || null;
          const qHeadingItem = bySection('heading_quick_links')[0] || null;
          const cHeadingItem = bySection('heading_certifications')[0] || null;
          const quickLinks = bySection('quick_link');
          const certifications = bySection('certification');
          const copyrightItem = bySection('copyright')[0] || null;

          return {
            brand: brandItem ? {
              title: brandItem.title || 'Kanova Life',
              description: brandItem.description || '',
              imageUrl: this.resolveImageUrl(brandItem.image || brandItem.imageUrl, '/images/logo-light.png')
            } : null,
            locations: locationsItem ? {
              title: locationsItem.title || 'Locations:',
              description: locationsItem.description || ''
            } : null,
            quickLinksHeading: qHeadingItem ? (qHeadingItem.title || 'Quick Links') : 'Quick Links',
            quickLinks,
            certificationsHeading: cHeadingItem ? (cHeadingItem.title || 'Certifications') : 'Certifications',
            certifications,
            copyright: copyrightItem ? (copyrightItem.title || copyrightItem.description || '') : ''
          };
        }
      }
      return this.getDefaultFooterContent();
    } catch (e) {
      console.warn('Error fetching Footer from Wix CMS:', e);
      return this.getDefaultFooterContent();
    }
  }

  getDefaultFooterContent() {
    return {
      brand: {
        title: 'Kanova Life',
        description: 'Canadian Red Cross Training Partner based in Thunder Bay, ON. Certified First Aid, CPR/AED and BLS courses for workplaces and individuals.',
        imageUrl: '/images/logo-light.png'
      },
      locations: {
        title: 'Locations:',
        description: 'Thunder Bay, Nipigon, Terrace Bay'
      },
      quickLinksHeading: 'Quick Links',
      quickLinks: [
        { id: 'ql-1', title: 'Home', linkUrl: '/', order: 1 },
        { id: 'ql-2', title: 'All Courses', linkUrl: '/courses', order: 2 },
        { id: 'ql-3', title: 'Training Locations', linkUrl: '/locations', order: 3 },
        { id: 'ql-4', title: 'First Aid Blog', linkUrl: '/blog', order: 4 }
      ],
      certificationsHeading: 'Certifications',
      certifications: [
        { id: 'cert-1', title: 'Standard First Aid (WSIB)', linkUrl: '', order: 1 },
        { id: 'cert-2', title: 'Emergency First Aid', linkUrl: '', order: 2 },
        { id: 'cert-3', title: 'CPR/AED Level C', linkUrl: '', order: 3 },
        { id: 'cert-4', title: 'Basic Life Support (BLS)', linkUrl: '', order: 4 }
      ],
      copyright: '© 2026 Kanova Life Safety & Training. Canadian Red Cross Training Partner.'
    };
  }

  // --- PAGE CONTENT CMS ---
  async getPageContent(pageKey = 'home') {
    try {
      const res = await this.fetchApi('/wix-data/v2/items/query', {
        method: 'POST',
        body: JSON.stringify({
          dataCollectionId: 'PageContent',
          query: {
            filter: { pageKey: { $eq: pageKey } },
            paging: { limit: 50 }
          }
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.dataItems && data.dataItems.length > 0) {
          const map = {};
          data.dataItems.forEach(item => {
            const d = item.data || {};
            const sec = d.sectionKey || item.id;
            map[sec] = { id: item.id, ...d };
          });
          return map;
        }
      }
      return this.getDefaultPageContent(pageKey);
    } catch (e) {
      console.warn(`Error fetching PageContent for ${pageKey} from Wix CMS:`, e);
      return this.getDefaultPageContent(pageKey);
    }
  }

  getDefaultPageContent(pageKey) {
    if (pageKey === 'home') {
      return {
        hero: {
          badge: "🛡️ Canadian Red Cross Training Partner",
          title: "WSIB Approved First Aid Training in Thunder Bay",
          subtitle: "As a Canadian Red Cross Training Partner, our first aid courses are WSIB approved in Ontario, so your certification meets workplace safety requirements with confidence.",
          imageUrl: "https://static.wixstatic.com/media/0ec70773d1ca4891a636a4623e110cc9.jpg",
          buttonText: "Book a Course →",
          buttonLink: "/courses"
        },
        about: {
          eyebrow: "ABOUT KANOVA LIFE",
          title: "Canadian Red Cross Training Partner in Thunder Bay",
          description: "Kanova Life provides Canadian Red Cross First Aid, CPR/AED and Basic Life Support training across Northern Ontario. Whether you need certification for your workplace, school program, or personal confidence, our experienced instructors deliver practical, hands-on courses in an engaging and supportive environment.",
          imageUrl: "https://static.wixstatic.com/media/2c3d7b_39839bc5388e4600b74859f9a2c7f3a1~mv2.jpg",
          buttonText: "Browse Upcoming Sessions →",
          buttonLink: "/courses",
          points: "✓ WSIB-compliant workplace first aid training\n✓ Interactive, hands-on classroom practice with manikins & AED trainers\n✓ Serving Thunder Bay, Nipigon, Terrace Bay and surrounding areas"
        },
        corporate: {
          eyebrow: "PRIVATE & CORPORATE TRAINING",
          title: "Custom Group Training for Your Team",
          description: "We bring Canadian Red Cross certified training directly to your workplace, facility or community center in Northern Ontario. Flexible scheduling for groups of all sizes.",
          buttonText: "Inquire for Group Training →",
          buttonLink: "/locations"
        },
        newsletter: {
          eyebrow: "STAY INFORMED & SAVE",
          title: "Subscribe to Our Newsletter",
          description: "Stay up to date with upcoming First Aid & CPR course schedules in Thunder Bay, safety tips, workplace compliance updates, and exclusive discount codes directly to your inbox."
        }
      };
    }

    if (pageKey === 'courses') {
      return {
        hero: {
          badge: "🛡️ WSIB Approved & Canadian Red Cross Certified",
          title: "Training Courses & Programs",
          subtitle: "Explore our 7 specialized training categories designed for workplaces, healthcare professionals, childcare providers, and individuals across Northern Ontario."
        }
      };
    }

    if (pageKey === 'locations') {
      return {
        hero: {
          title: "Our Training Locations",
          subtitle: "Comfortable, accessible community training centers across Northern Ontario."
        }
      };
    }

    if (pageKey === 'blog') {
      return {
        hero: {
          title: "First Aid & Safety Insights",
          subtitle: "Practical guides and training updates from Canadian Red Cross certified instructors."
        }
      };
    }

    return {};
  }

  async getBlogBySlug(slugOrId) {
    const blogs = await this.getBlogs();
    if (!blogs || !blogs.length) return null;
    const clean = (slugOrId || '').toLowerCase().trim();
    return blogs.find(b =>
      (b.slug && b.slug.toLowerCase() === clean) ||
      (b.id && b.id.toLowerCase() === clean) ||
      (b.title && b.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') === clean)
    ) || blogs[0];
  }

  getDefaultBlogs() {
    return [
      {
        id: "b1",
        title: "What to Expect at Your First Aid & CPR Course",
        slug: "what-to-expect-at-your-first-aid-and-cpr-course",
        category: "Training Tips",
        date: "November 20, 2026",
        author: "Kanova Life Instructors",
        readTime: "5 min read",
        imageUrl: "https://static.wixstatic.com/media/0ec70773d1ca4891a636a4623e110cc9.jpg",
        excerpt: "Never taken a Red Cross course before? Here is how a typical training day runs, from check-in to certification.",
        content: `Arriving for your first Canadian Red Cross First Aid & CPR/AED course can feel a little intimidating if you’ve never participated in emergency skills training before. At Kanova Life, our goal is to create a welcoming, practical, and highly supportive learning environment where you leave feeling confident and fully prepared to save a life.

### 1. Morning Check-In & Welcome
When you arrive at our community training center in Thunder Bay, Nipigon, or Terrace Bay, you'll be greeted by your certified Red Cross instructor. You'll sign in, receive your training workbook and reference materials, and get settled at your training station equipped with sanitized equipment.

### 2. Interactive Theory & Real-World Scenarios
Rather than boring lectures, our training uses multimedia presentations, discussion, and real-world Ontario workplace scenarios. You will explore emergency scene assessment, when and how to call 911, and how to protect yourself with personal protective equipment (PPE).

### 3. Hands-On CPR & AED Practice
Every participant practices directly on feedback-enabled adult, child, and infant manikins. You will master the rhythm and depth of 30 chest compressions and 2 rescue breaths, alongside automated external defibrillator (AED) operation.

### 4. Comprehensive First Aid Skills
In the afternoon, you will practice hands-on bandaging, wound packing, tourniquet application, splinting, and auto-injector (EpiPen) administration for severe allergic reactions.

### 5. Knowledge Verification & Digital Certification
At the end of the day, there is a simple multiple-choice knowledge assessment. Upon successful completion, your official 3-year Canadian Red Cross digital certificate will be issued to your email within 24-48 hours!`
      },
      {
        id: "b2",
        title: "When Should You Recertify Your First Aid?",
        slug: "when-should-you-recertify-your-first-aid",
        category: "Certification",
        date: "November 15, 2026",
        author: "Kanova Life Instructors",
        readTime: "4 min read",
        imageUrl: "https://static.wixstatic.com/media/2c3d7b_39839bc5388e4600b74859f9a2c7f3a1~mv2.jpg",
        excerpt: "Red Cross certifications last three years. Learn when a recert course is the right choice and how to plan ahead.",
        content: `Under Canadian Red Cross and Ontario WSIB guidelines, Standard (Intermediate) First Aid and CPR/AED certifications remain valid for up to 3 years. However, waiting until your certificate has completely expired can cost you extra time and money.

### Why Recertification Matters
Emergency response skills naturally degrade over time if you don't use them regularly. Recertification refreshes your muscle memory, updates you on any new clinical protocols (such as recent ILCOR guideline updates), and keeps you legally compliant in your workplace.

### The 1-Day Recertification Option vs Full Course
If your current Canadian Red Cross Intermediate (Standard) First Aid certificate has NOT expired, you are eligible to take a fast-tracked, 1-day recertification course. This saves you an entire training day and offers a discounted course fee ($130 instead of the full course fee).

### Important Rules for Recertification
- You must hold a valid, unexpired Canadian Red Cross certification on the day of the course.
- You cannot recertify a certificate that has already expired; once expired, WSIB regulations require completing the full course again.
- A recertification certificate cannot be recertified consecutively; your next renewal must be a full course.

### When Should You Book?
We strongly advise booking your recertification training at least 30 to 60 days before your certification's expiry date to ensure you secure an open seat before your workplace credentials lapse.`
      },
      {
        id: "b3",
        title: "5 CPR Steps Everyone Should Know",
        slug: "5-cpr-steps-everyone-should-know",
        category: "Safety",
        date: "November 10, 2026",
        author: "Kanova Life Instructors",
        readTime: "4 min read",
        imageUrl: "https://static.wixstatic.com/media/2c3d7b_82a57891a9bf4c1f938f772967e22bbc~mv2.jpg",
        excerpt: "Acting quickly in a cardiac emergency saves lives. A simple refresher on the essential steps you will master in class.",
        content: `Cardiac arrest can happen anywhere—at home, at work, or in public. When a person's heart stops beating, brain damage can begin in as little as 4 minutes, and survival chances drop by 10% for every minute without CPR. Here are the 5 vital steps taught in Canadian Red Cross courses:

Step 1: Check the Scene & Responsiveness Before rushing in, ensure the scene is safe for you. Tap the victim's shoulders firmly and shout loudly: 'Are you okay?'. Look for normal chest rise and fall for no more than 5 to 10 seconds.

Step 2: Call 911 & Request an AED If the person is unresponsive and not breathing normally, point directly at a specific bystander and say: 'You, call 911 and bring an AED!'. If you are alone, call 911 on speakerphone immediately.

Step 3: Position Your Hands in the Center of the Chest Place the heel of one hand in the center of the person's chest (lower half of the breastbone). Interlock the fingers of your other hand on top. Keep your arms straight and position your shoulders directly over your hands.

Step 4: Push Hard and Fast (100–120 Compressions Per Minute) Compress the chest at least 5 cm (2 inches) deep at a rate of 100 to 120 beats per minute (to the beat of 'Stayin' Alive'). Allow complete chest recoil between each push. If trained in rescue breaths, deliver 30 compressions followed by 2 breaths; if untrained, perform continuous hands-only CPR.

Step 5: Turn On the AED Immediately As soon as the Automated External Defibrillator arrives, turn it on and follow its clear voice prompts. Apply the electrode pads to the person's bare chest as shown on the diagrams, ensure no one is touching the person, and press the shock button if advised by the machine.

Taking an in-person first aid and CPR course gives you the hands-on muscle memory that makes these steps second nature in a real crisis.`
      }
    ];
  }

  getCategories(courses = []) {
    const baseCategories = [
      {
        id: "cat-intermediate",
        name: "Intermediate First Aid Courses",
        shortName: "Intermediate First Aid",
        note: "Formerly called Standard First Aid, but now officially renamed Intermediate First Aid by the Canadian Red Cross"
      },
      {
        id: "cat-basic",
        name: "Basic First Aid Courses",
        shortName: "Basic First Aid",
        note: "Formerly called Emergency First Aid, but now officially renamed Basic First Aid Courses by Canadian Red Cross"
      },
      {
        id: "cat-cpr",
        name: "CPR Courses",
        shortName: "CPR Courses"
      },
      {
        id: "cat-bls",
        name: "Basic Life Support (BLS) Courses",
        shortName: "Basic Life Support (BLS)",
        isComingSoon: true,
        badge: "Coming Soon",
        note: "Coming Soon — Registration opening soon for healthcare professionals"
      },
      {
        id: "cat-marine",
        name: "Marine First Aid Courses",
        shortName: "Marine First Aid"
      },
      {
        id: "cat-mask",
        name: "Mask Fit Testing",
        shortName: "Mask Fit Testing",
        isComingSoon: true,
        badge: "Coming Soon",
        note: "Coming Soon — Qualitative N95 & Respirator Fit Testing"
      },
      {
        id: "cat-childcare",
        name: "Child Care First Aid",
        shortName: "Child Care First Aid"
      }
    ];

    if (!courses || !courses.length) {
      return baseCategories;
    }

    const result = [...baseCategories];
    const existingIds = new Set(baseCategories.map(c => c.id.toLowerCase().trim()));

    courses.forEach(c => {
      let rawCat = (c.category || '').trim();
      let cleanCat = rawCat.replace(/\s*\(\s*coming\s*soon\s*\)/i, '').trim();
      let catId = (c.categoryId || '').trim().toLowerCase();
      if (!catId && cleanCat) {
        catId = 'cat-' + cleanCat.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      }

      if (catId && !existingIds.has(catId)) {
        result.push({
          id: catId,
          name: cleanCat || rawCat,
          shortName: cleanCat || rawCat,
          note: c.categoryNote || '',
          isComingSoon: !!c.isComingSoon || rawCat.toLowerCase().includes('coming soon')
        });
        existingIds.add(catId);
      }
    });

    return result;
  }

  getDefaultCourses() {
    return [
      // 1. Intermediate First Aid Courses
      {
        id: "c-ifa-blended",
        aliasId: "c2",
        categoryId: "cat-intermediate",
        category: "Intermediate First Aid Courses",
        categoryNote: "Formerly called Standard First Aid, but now officially renamed Intermediate First Aid by the Canadian Red Cross",
        title: "Intermediate First Aid CPR/AED Level C (Blended)",
        name: "Intermediate First Aid CPR/AED Level C (Blended)",
        slug: "intermediate-first-aid-cpr-aed-level-c-blended",
        price: 145,
        imageUrl: "/images/course-2.jpg",
        duration: "Blended (Online + 1 Day In-Class)",
        format: "Blended (Online + In-Class)",
        certification: "3-Year WSIB Recognized",
        badge: "Blended",
        isComingSoon: false,
        prerequisites: "None.",
        description: "Comprehensive Canadian Red Cross Intermediate First Aid training combining self-paced online theory and hands-on skills."
      },
      {
        id: "c-ifa-recert",
        aliasId: "c1",
        categoryId: "cat-intermediate",
        category: "Intermediate First Aid Courses",
        categoryNote: "Formerly called Standard First Aid, but now officially renamed Intermediate First Aid by the Canadian Red Cross",
        title: "Intermediate First Aid CPR/AED Level C Recertification",
        name: "Intermediate First Aid CPR/AED Level C Recertification",
        slug: "intermediate-first-aid-cpr-aed-level-c-recertification",
        price: 110,
        imageUrl: "/images/course-1.jpg",
        duration: "1 Day (6-8 hrs)",
        format: "In-Person Classroom",
        certification: "3-Year WSIB Recognized",
        badge: "Recertification",
        isComingSoon: false,
        prerequisites: "Must hold a current, unexpired Canadian Red Cross Intermediate First Aid (or Standard First Aid) CPR/AED Level C certificate on the date of training.",
        description: "Canadian Red Cross Intermediate First Aid Recertification course for individuals renewing valid credentials."
      },
      {
        id: "c-ifa-2day",
        aliasId: "c3",
        categoryId: "cat-intermediate",
        category: "Intermediate First Aid Courses",
        categoryNote: "Formerly called Standard First Aid, but now officially renamed Intermediate First Aid by the Canadian Red Cross",
        title: "Intermediate First Aid CPR/AED Level C (2-Day In-Person)",
        name: "Intermediate First Aid CPR/AED Level C (2-Day In-Person)",
        slug: "intermediate-first-aid-cpr-aed-level-c-2-day",
        price: 165,
        imageUrl: "/images/course-3.jpg",
        duration: "2 Days (14-16 hrs)",
        format: "In-Person Classroom",
        certification: "3-Year WSIB Recognized",
        badge: "2-Day In-Person",
        isComingSoon: false,
        prerequisites: "None.",
        description: "Comprehensive two-day Canadian Red Cross certification covering first aid, CPR/AED protocols, and workplace emergency response."
      },

      // 2. Basic First Aid Courses
      {
        id: "c-bfa-blended",
        aliasId: "c5",
        categoryId: "cat-basic",
        category: "Basic First Aid Courses",
        categoryNote: "Formerly called Emergency First Aid, but now officially renamed Basic First Aid Courses by Canadian Red Cross",
        title: "Basic First Aid CPR/AED Level C (Blended)",
        name: "Basic First Aid CPR/AED Level C (Blended)",
        slug: "basic-first-aid-cpr-aed-level-c-blended",
        price: 105,
        imageUrl: "/images/course-5.jpg",
        duration: "Blended (Online + Half Day In-Class)",
        format: "Blended (Online + In-Class)",
        certification: "3-Year WSIB Recognized",
        badge: "Blended",
        isComingSoon: false,
        prerequisites: "None.",
        description: "Flexible basic first aid and CPR Level C training with online modules and an in-person practical skills session."
      },
      {
        id: "c-bfa-1day",
        aliasId: "c4",
        categoryId: "cat-basic",
        category: "Basic First Aid Courses",
        categoryNote: "Formerly called Emergency First Aid, but now officially renamed Basic First Aid Courses by Canadian Red Cross",
        title: "Basic First Aid CPR/AED Level C (1-Day In-Person)",
        name: "Basic First Aid CPR/AED Level C (1-Day In-Person)",
        slug: "basic-first-aid-cpr-aed-level-c-1-day",
        price: 115,
        imageUrl: "/images/course-4.jpg",
        duration: "1 Day (6.5-8 hrs)",
        format: "In-Person Classroom",
        certification: "3-Year WSIB Recognized",
        badge: "1-Day In-Person",
        isComingSoon: false,
        prerequisites: "None.",
        description: "Practical one-day course covering essential life-saving first aid skills and CPR/AED for workplace compliance."
      },

      // 3. CPR Courses
      {
        id: "c-cpr-blended",
        categoryId: "cat-cpr",
        category: "CPR Courses",
        categoryNote: "",
        title: "CPR/AED Level C (Blended)",
        name: "CPR/AED Level C (Blended)",
        slug: "cpr-aed-level-c-blended",
        price: 75,
        imageUrl: "/images/course-1.jpg",
        duration: "Online Theory + 2 hrs In-Class",
        format: "Blended (Online + In-Class)",
        certification: "3-Year WSIB Recognized",
        badge: "Blended",
        isComingSoon: false,
        prerequisites: "None.",
        description: "CPR and AED Level C covering adult, child, and infant resuscitation skills and choking relief protocols."
      },
      {
        id: "c-cpr-recert",
        categoryId: "cat-cpr",
        category: "CPR Courses",
        categoryNote: "",
        title: "CPR/AED Level C Recertification",
        name: "CPR/AED Level C Recertification",
        slug: "cpr-aed-level-c-recertification",
        price: 60,
        imageUrl: "/images/course-2.jpg",
        duration: "Half Day (4 hrs)",
        format: "In-Person Classroom",
        certification: "3-Year WSIB Recognized",
        badge: "Recertification",
        isComingSoon: false,
        prerequisites: "Must hold a current, unexpired Canadian Red Cross CPR/AED Level C certificate on the date of training.",
        description: "Renew your CPR/AED Level C certification with this practical refresher and skills verification session."
      },

      // 4. Basic Life Support (BLS) Courses (coming soon)
      {
        id: "c-bls-hcp",
        categoryId: "cat-bls",
        category: "Basic Life Support (BLS) Courses (coming soon)",
        categoryNote: "Registration opening soon for healthcare professionals",
        isComingSoon: true,
        title: "Basic Life Support (CPR-HCP)",
        name: "Basic Life Support (CPR-HCP)",
        slug: "basic-life-support-cpr-hcp",
        price: 85,
        imageUrl: "/images/course-3.jpg",
        duration: "4-5 hrs In-Person",
        format: "Healthcare Professional",
        certification: "1-Year Certification",
        badge: "Coming Soon",
        prerequisites: "None.",
        description: "High-performance resuscitation training designed for healthcare professionals, nurses, paramedics, and first responders."
      },
      {
        id: "c-bls-recert",
        categoryId: "cat-bls",
        category: "Basic Life Support (BLS) Courses (coming soon)",
        categoryNote: "Registration opening soon for healthcare professionals",
        isComingSoon: true,
        title: "Basic Life Support (CPR-HCP) Recertification",
        name: "Basic Life Support (CPR-HCP) Recertification",
        slug: "basic-life-support-cpr-hcp-recertification",
        price: 65,
        imageUrl: "/images/course-4.jpg",
        duration: "2-3 hrs In-Person",
        format: "Healthcare Professional",
        certification: "1-Year Recertification",
        badge: "Coming Soon",
        prerequisites: "Must hold a current, unexpired Basic Life Support (BLS / CPR-HCP) certificate on the date of training.",
        description: "Annual BLS recertification course for practicing medical and healthcare professionals."
      },

      // 5. Marine First Aid Courses
      {
        id: "c-marine-2day",
        aliasId: "c7",
        categoryId: "cat-marine",
        category: "Marine First Aid Courses",
        categoryNote: "",
        title: "Marine Basic First Aid CPR/AED Level C (2-Day)",
        name: "Marine Basic First Aid CPR/AED Level C (2-Day)",
        slug: "marine-basic-first-aid-cpr-aed-level-c-2-day",
        price: 185,
        imageUrl: "/images/course-7.jpg",
        duration: "2 Days (16 hrs)",
        format: "In-Person Maritime",
        certification: "Transport Canada Approved",
        badge: "2-Day Maritime",
        isComingSoon: false,
        prerequisites: "None.",
        description: "Transport Canada-approved first aid training for mariners, boat crews, and commercial fishing vessels."
      },

      // 6. Mask Fit Testing (coming soon)
      {
        id: "c-mask-n95",
        categoryId: "cat-mask",
        category: "Mask Fit Testing (coming soon)",
        categoryNote: "Qualitative N95 & Respirator Fit Testing",
        isComingSoon: true,
        title: "N95 Mask Fit Testing (Qualitative)",
        name: "N95 Mask Fit Testing (Qualitative)",
        slug: "n95-mask-fit-testing-qualitative",
        price: 50,
        imageUrl: "/images/course-5.jpg",
        duration: "20-30 mins",
        format: "Qualitative Fit Test",
        certification: "CSA Standard Z94.4",
        badge: "Coming Soon",
        prerequisites: "None.",
        description: "Qualitative fit testing using Bitrex or Saccharin to ensure a safe, hermetic seal for N95 particulate respirators."
      },
      {
        id: "c-mask-halfface",
        categoryId: "cat-mask",
        category: "Mask Fit Testing (coming soon)",
        categoryNote: "Qualitative N95 & Respirator Fit Testing",
        isComingSoon: true,
        title: "Half-Face Respirator Fit Testing (Qualitative)",
        name: "Half-Face Respirator Fit Testing (Qualitative)",
        slug: "half-face-respirator-fit-testing-qualitative",
        price: 60,
        imageUrl: "/images/course-6.jpg",
        duration: "30 mins",
        format: "Qualitative Fit Test",
        certification: "CSA Standard Z94.4",
        badge: "Coming Soon",
        prerequisites: "None.",
        description: "Mandatory workplace safety fit test for half-face elastomeric respirators in industrial and healthcare settings."
      },
      {
        id: "c-mask-fullface",
        categoryId: "cat-mask",
        category: "Mask Fit Testing (coming soon)",
        categoryNote: "Qualitative N95 & Respirator Fit Testing",
        isComingSoon: true,
        title: "Full-Face Respirator Fit Testing (Qualitative)",
        name: "Full-Face Respirator Fit Testing (Qualitative)",
        slug: "full-face-respirator-fit-testing-qualitative",
        price: 70,
        imageUrl: "/images/course-7.jpg",
        duration: "30-45 mins",
        format: "Qualitative Fit Test",
        certification: "CSA Standard Z94.4",
        badge: "Coming Soon",
        prerequisites: "None.",
        description: "Professional qualitative fit testing for full-facepiece respiratory protection equipment."
      },

      // 7. Child Care First Aid
      {
        id: "c-childcare-2day",
        aliasId: "c6",
        categoryId: "cat-childcare",
        category: "Child Care First Aid",
        categoryNote: "",
        title: "Standard Child Care First Aid CPR/AED Level B (2-Day In-Person)",
        name: "Standard Child Care First Aid CPR/AED Level B (2-Day In-Person)",
        slug: "standard-child-care-first-aid-cpr-aed-level-b-2-day",
        price: 155,
        imageUrl: "/images/course-6.jpg",
        duration: "2 Days (14-16 hrs)",
        format: "In-Person Classroom",
        certification: "3-Year WSIB & Child Care Recognized",
        badge: "2-Day Child Care",
        isComingSoon: false,
        prerequisites: "None.",
        description: "Specialized Canadian Red Cross first aid training designed for daycare educators, school staff, and childcare providers."
      }
    ];
  }
  getCourseCollectionId(courseOrId) {
    if (!courseOrId) return null;
    if (typeof courseOrId === 'object' && courseOrId.scheduleCollectionId) {
      return courseOrId.scheduleCollectionId;
    }
    const map = {
      'f2a37066-3b9d-4435-9e12-b7138fe9259f': 'Course_IFA_Blended',
      'intermediate-first-aid-cpr-aed-level-c-blended': 'Course_IFA_Blended',
      'c-ifa-blended': 'Course_IFA_Blended',
      'c2': 'Course_IFA_Blended',
      '029c8d61-cc0d-4749-81b9-05ca2e8655a9': 'Course_IFA_Recert',
      'intermediate-first-aid-cpr-aed-level-c-recertification': 'Course_IFA_Recert',
      'c-ifa-recert': 'Course_IFA_Recert',
      'c1': 'Course_IFA_Recert',
      '2d98266f-a8de-4bd7-952a-497d8b548ef2': 'Course_IFA_2Day',
      'intermediate-first-aid-cpr-aed-level-c-2-day': 'Course_IFA_2Day',
      'c-ifa-2day': 'Course_IFA_2Day',
      'c3': 'Course_IFA_2Day',
      '6b41f432-1b39-429e-ae6c-da5458ad7c3c': 'Course_BFA_Blended',
      'basic-first-aid-cpr-aed-level-c-blended': 'Course_BFA_Blended',
      'c-bfa-blended': 'Course_BFA_Blended',
      'c5': 'Course_BFA_Blended',
      '62648b60-1657-46a5-a621-3ab6b364a653': 'Course_BFA_1Day',
      'basic-first-aid-cpr-aed-level-c-1-day': 'Course_BFA_1Day',
      'c-bfa-1day': 'Course_BFA_1Day',
      'c4': 'Course_BFA_1Day',
      '45b703d3-76c3-4ca6-80e2-de1c28725b53': 'Course_CPR_Blended',
      'cpr-aed-level-c-blended': 'Course_CPR_Blended',
      'c-cpr-blended': 'Course_CPR_Blended',
      '6913d816-9c99-448d-a431-e871a0642d7a': 'Course_CPR_Recert',
      'cpr-aed-level-c-recertification': 'Course_CPR_Recert',
      'c-cpr-recert': 'Course_CPR_Recert',
      '44588915-1626-4eab-ab08-817edf878806': 'Course_BLS_HCP',
      'basic-life-support-cpr-hcp': 'Course_BLS_HCP',
      'c-bls-hcp': 'Course_BLS_HCP',
      'd1524e38-add1-42f0-859e-56f8aa715cd8': 'Course_BLS_Recert',
      'basic-life-support-cpr-hcp-recertification': 'Course_BLS_Recert',
      'c-bls-recert': 'Course_BLS_Recert',
      'd14ae4a9-8d12-49f0-a39f-f487dc2814c9': 'Course_Marine_2Day',
      'marine-basic-first-aid-cpr-aed-level-c-2-day': 'Course_Marine_2Day',
      'c-marine-2day': 'Course_Marine_2Day',
      'c7': 'Course_Marine_2Day',
      '1f36e1fd-18d0-45ab-a20b-ff94cc88a529': 'Course_Mask_N95',
      'n95-mask-fit-testing-qualitative': 'Course_Mask_N95',
      'c-mask-n95': 'Course_Mask_N95',
      '5925cfc0-0226-4cd5-b695-94ebc15ac8bd': 'Course_Mask_HalfFace',
      'half-face-respirator-fit-testing-qualitative': 'Course_Mask_HalfFace',
      'c-mask-halfface': 'Course_Mask_HalfFace',
      '22b41511-bc5a-4c82-8240-70b78a8ee684': 'Course_Mask_FullFace',
      'full-face-respirator-fit-testing-qualitative': 'Course_Mask_FullFace',
      'c-mask-fullface': 'Course_Mask_FullFace',
      '3b3c2fd5-c621-4551-adce-b79e3d92915b': 'Course_ChildCare_2Day',
      'standard-child-care-first-aid-cpr-aed-level-b-2-day': 'Course_ChildCare_2Day',
      'c-childcare-2day': 'Course_ChildCare_2Day',
      'c6': 'Course_ChildCare_2Day'
    };
    const keys = typeof courseOrId === 'string'
      ? [courseOrId]
      : [courseOrId._id, courseOrId.id, courseOrId.slug, courseOrId.aliasId];
    for (const k of keys) {
      if (k && map[String(k).toLowerCase().trim()]) {
        return map[String(k).toLowerCase().trim()];
      }
    }
    return null;
  }

  getMemberSession() {
    try {
      const token = sessionStorage.getItem('wix_member_token');
      const exp = parseInt(sessionStorage.getItem('wix_member_exp') || '0', 10);
      const email = sessionStorage.getItem('wix_member_email') || '';
      if (token && exp > Date.now() + 60000 && email) {
        return { token, email };
      }
    } catch {}
    return null;
  }

  logoutMember() {
    try {
      sessionStorage.removeItem('wix_member_token');
      sessionStorage.removeItem('wix_member_exp');
      sessionStorage.removeItem('wix_member_email');
    } catch {}
  }

  async loginMember(email, password) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const allowedAdmins = ['cms.scaleup@gmail.com', 'kamalak8898@gmail.com'];
    if (!allowedAdmins.includes(cleanEmail)) {
      throw new Error('Access denied: only authorized admin accounts can sign in.');
    }
    const loginRes = await this.fetchApi('/_api/iam/authentication/v2/login', {
      method: 'POST',
      body: JSON.stringify({
        login_id: { email: cleanEmail },
        password
      })
    });
    const loginData = await loginRes.json().catch(() => ({}));
    if (!loginRes.ok || loginData.state !== 'SUCCESS' || !loginData.sessionToken) {
      const msg = loginData?.message || loginData?.details?.applicationError?.description || 'Invalid email or password.';
      throw new Error(msg);
    }

    const randomBytes = new Uint8Array(32);
    crypto.getRandomValues(randomBytes);
    const toBase64Url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const codeVerifier = toBase64Url(randomBytes);
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codeVerifier));
    const codeChallenge = toBase64Url(digest);
    const state = toBase64Url(crypto.getRandomValues(new Uint8Array(16)));

    const redirRes = await this.fetchApi('/_api/redirects-api/v1/redirect-session', {
      method: 'POST',
      body: JSON.stringify({
        auth: {
          authRequest: {
            clientId: WIX_CONFIG.clientId,
            codeChallenge,
            codeChallengeMethod: 'S256',
            responseMode: 'web_message',
            responseType: 'code',
            scope: 'offline_access',
            state,
            sessionToken: loginData.sessionToken
          }
        }
      })
    });
    const redirData = await redirRes.json().catch(() => ({}));
    const authUrl = redirData?.redirectSession?.fullUrl;
    if (!redirRes.ok || !authUrl) {
      throw new Error(redirData?.message || 'Failed to start member authorization session.');
    }

    const code = await new Promise((resolve, reject) => {
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error('Member authorization timed out.'));
      }, 15000);
      const onMessage = (event) => {
        const payload = event.data;
        if (payload && payload.state === state && payload.code) {
          cleanup();
          resolve(payload.code);
        } else if (payload && payload.state === state && payload.error) {
          cleanup();
          reject(new Error(payload.errorDescription || payload.error));
        }
      };
      const cleanup = () => {
        clearTimeout(timer);
        window.removeEventListener('message', onMessage);
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      };
      window.addEventListener('message', onMessage);
      iframe.src = authUrl;
      document.body.appendChild(iframe);
    });

    const tokenRes = await fetch(`${WIX_CONFIG.apiBase}/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientId: WIX_CONFIG.clientId,
        grantType: 'authorization_code',
        code,
        codeVerifier
      })
    });
    const tokenData = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData?.error_description || 'Failed to obtain member access token.');
    }
    const expiresAt = Date.now() + ((tokenData.expires_in || 14400) * 1000);
    sessionStorage.setItem('wix_member_token', tokenData.access_token);
    sessionStorage.setItem('wix_member_exp', expiresAt.toString());
    sessionStorage.setItem('wix_member_email', cleanEmail);
    return { token: tokenData.access_token, email: cleanEmail };
  }

  async sendPasswordResetEmail(email) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const allowedAdmins = ['cms.scaleup@gmail.com', 'kamalak8898@gmail.com'];
    if (!allowedAdmins.includes(cleanEmail)) {
      throw new Error('Access denied: only authorized admin accounts can request a password reset.');
    }
    const origin = (typeof window !== 'undefined' && window.location && window.location.origin)
      ? window.location.origin
      : 'https://kanovalife.ca';
    const res = await this.fetchApi('/_api/iam/recovery/v1/send-email', {
      method: 'POST',
      body: JSON.stringify({
        email: cleanEmail,
        redirect: {
          url: `${origin}/#/schedule-manager`,
          clientId: WIX_CONFIG.clientId
        }
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.message || data?.details?.applicationError?.description || 'Failed to send password reset email.');
    }
    return true;
  }

  async fetchMemberApi(endpoint, options = {}) {
    const session = this.getMemberSession();
    if (!session) throw new Error('Admin login required.');
    const authHeader = session.token.startsWith('Bearer ') ? session.token : `Bearer ${session.token}`;
    return fetch(`${WIX_CONFIG.apiBase}${endpoint}`, {
      ...options,
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json',
        'wix-site-id': WIX_CONFIG.siteId,
        ...(options.headers || {})
      }
    });
  }

  async getScheduledDates() {
    try {
      const res = await this.fetchApi('/wix-data/v2/items/query', {
        method: 'POST',
        body: JSON.stringify({
          dataCollectionId: 'ScheduledDates',
          query: { sort: [{ fieldName: 'dateKey', order: 'ASC' }], paging: { limit: 100 } }
        })
      });
      if (!res.ok) return [];
      const data = await res.json();
      return (data.dataItems || []).map(item => ({ id: item.id, ...item.data }));
    } catch {
      return [];
    }
  }

  async getCourseSchedules(courseOrCollectionId) {
    const colId = (typeof courseOrCollectionId === 'string' && courseOrCollectionId.startsWith('Course_'))
      ? courseOrCollectionId
      : this.getCourseCollectionId(courseOrCollectionId);
    if (!colId) return [];
    try {
      const res = await this.fetchApi('/wix-data/v2/items/query', {
        method: 'POST',
        body: JSON.stringify({
          dataCollectionId: colId,
          query: { sort: [{ fieldName: 'dateKey', order: 'ASC' }], paging: { limit: 100 } }
        })
      });
      if (!res.ok) return [];
      const data = await res.json();
      return (data.dataItems || []).map(item => ({ id: item.id, collectionId: colId, ...item.data }));
    } catch {
      return [];
    }
  }

  async addCourseSchedule({ course, dateKey, displayDate, sessionTime, city, venue, maxParticipants }) {
    const colId = this.getCourseCollectionId(course);
    if (!colId) throw new Error('Selected course does not have a schedule collection.');
    const existingAll = await this.getScheduledDates();
    const conflict = existingAll.find(d => (d.dateKey || '').trim() === dateKey.trim());
    if (conflict) {
      throw new Error(`Date conflict: "${conflict.courseTitle}" at ${conflict.venue} (${conflict.city}) is already scheduled on ${conflict.displayDate || dateKey}. Only 1 course and 1 venue are allowed per day.`);
    }

    const lockPayload = {
      dateKey,
      displayDate,
      sessionTime,
      courseId: course._id || course.id,
      courseCollectionId: colId,
      courseTitle: course.title || course.name,
      city,
      venue,
      maxParticipants: Number(maxParticipants) || 18,
      isActive: true
    };

    const lockRes = await this.fetchMemberApi('/wix-data/v2/items', {
      method: 'POST',
      body: JSON.stringify({ dataCollectionId: 'ScheduledDates', dataItem: { data: lockPayload } })
    });
    const lockData = await lockRes.json().catch(() => ({}));
    if (!lockRes.ok || !lockData?.dataItem?.id) {
      throw new Error(lockData?.message || 'Unable to lock this date (it may already be scheduled for another course or venue).');
    }

    const courseItemRes = await this.fetchMemberApi('/wix-data/v2/items', {
      method: 'POST',
      body: JSON.stringify({
        dataCollectionId: colId,
        dataItem: {
          data: {
            dateKey,
            displayDate,
            sessionTime,
            city,
            venue,
            maxParticipants: Number(maxParticipants) || 18,
            isActive: true
          }
        }
      })
    });
    const courseItemData = await courseItemRes.json().catch(() => ({}));
    if (!courseItemRes.ok || !courseItemData?.dataItem?.id) {
      await this.fetchMemberApi(`/wix-data/v2/items/${lockData.dataItem.id}?dataCollectionId=ScheduledDates`, { method: 'DELETE' }).catch(() => {});
      throw new Error(courseItemData?.message || 'Failed to save schedule to the course collection.');
    }

    return {
      lockId: lockData.dataItem.id,
      courseItemId: courseItemData.dataItem.id,
      collectionId: colId
    };
  }

  async deleteCourseSchedule({ collectionId, courseItemId, dateKey }) {
    if (collectionId && courseItemId) {
      const delCourseRes = await this.fetchMemberApi(`/wix-data/v2/items/${courseItemId}?dataCollectionId=${encodeURIComponent(collectionId)}`, {
        method: 'DELETE'
      });
      if (!delCourseRes.ok) {
        throw new Error('Failed to delete item from course collection.');
      }
    }
    if (dateKey) {
      const allLocks = await this.getScheduledDates();
      const matching = allLocks.filter(d => (d.dateKey || '').trim() === dateKey.trim());
      for (const m of matching) {
        await this.fetchMemberApi(`/wix-data/v2/items/${m.id}?dataCollectionId=ScheduledDates`, { method: 'DELETE' });
      }
    }
    return true;
  }

  async updateLocationEmail(locationId, { address, emailSubject, emailBody }) {
    const res = await this.fetchMemberApi(`/wix-data/v2/items/${locationId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        dataCollectionId: 'Locations',
        patch: {
          dataItemId: locationId,
          fieldModifications: [
            { fieldPath: 'address', action: 'SET_FIELD', setFieldOptions: { value: address } },
            { fieldPath: 'emailSubject', action: 'SET_FIELD', setFieldOptions: { value: emailSubject } },
            { fieldPath: 'emailBody', action: 'SET_FIELD', setFieldOptions: { value: emailBody } }
          ]
        }
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message || 'Failed to update location email template.');
    return data;
  }

  async updateBookingStatus(bookingId, fields) {
    const fieldModifications = Object.entries(fields).map(([fieldPath, value]) => ({
      fieldPath,
      action: 'SET_FIELD',
      setFieldOptions: { value }
    }));
    const res = await this.fetchApi(`/wix-data/v2/items/${bookingId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        dataCollectionId: 'Bookings',
        patch: { dataItemId: bookingId, fieldModifications }
      })
    });
    return res.ok;
  }

  interpolateLocationEmail(template, vars = {}) {
    if (!template) return '';
    return String(template)
      .replace(/\{\{\s*studentName\s*\}\}/gi, vars.studentName || 'Student')
      .replace(/\{\{\s*courseTitle\s*\}\}/gi, vars.courseTitle || '')
      .replace(/\{\{\s*sessionDate\s*\}\}/gi, vars.sessionDate || '')
      .replace(/\{\{\s*sessionTime\s*\}\}/gi, vars.sessionTime || '')
      .replace(/\{\{\s*venue\s*\}\}/gi, vars.venue || '')
      .replace(/\{\{\s*city\s*\}\}/gi, vars.city || '')
      .replace(/\{\{\s*address\s*\}\}/gi, vars.address || '');
  }
}

const wixClient = new WixClient();
if (typeof window !== 'undefined') {
  window.wixClient = wixClient;
}
export { wixClient };
export default wixClient;
