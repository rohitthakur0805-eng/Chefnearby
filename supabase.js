/* ChefNearby Supabase booking integration.
 * Uses only the public/publishable key in the browser. Never put a service-role key here.
 */
(function () {
  'use strict';

  const config = window.CHEFNEARME || {};
  let client = null;

  function getClient() {
    if (client) return client;
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      throw new Error('Supabase client library did not load. Please refresh and try again.');
    }
    if (!config.supabaseUrl || !config.supabasePublishableKey) {
      throw new Error('Supabase configuration is missing. Please contact ChefNearby.');
    }
    client = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey);
    return client;
  }

  function value(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  function trackEvent(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }

  function guestCount(raw) {
    const match = String(raw || '').match(/\d+/);
    const count = match ? Number(match[0]) : 1;
    return Math.min(500, Math.max(1, Number.isFinite(count) ? count : 1));
  }

  function indiaDate(offsetDays = 0) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date());
    const part = Object.fromEntries(parts.map(item => [item.type, item.value]));
    return new Date(Date.UTC(Number(part.year), Number(part.month) - 1, Number(part.day) + offsetDays))
      .toISOString().slice(0, 10);
  }

  function dateValue() {
    return value('date') || indiaDate(1);
  }

  function categoryKey(service) {
    const raw = String(service || '').toLowerCase().replace(/^nearby\s+/, '').replace(/\s+/g, ' ').trim();
    const aliases = {
      'party chef': 'private chef',
      'private dining': 'private chef',
      'daily cook': 'home cook',
      'cook': 'home cook',
      'waiter': 'waiter / server',
      'waiter/server': 'waiter / server',
      'babysitter / nanny': 'babysitter',
      'cleaner / housekeeping': 'cleaner',
      'event decorator': 'decorator',
      'makeup artist / beautician': 'makeup artist',
      'beautician': 'makeup artist',
      'makeup artist / beautician': 'makeup artist',
      'babysitter / nanny': 'babysitter',
      'cleaner / housekeeping': 'cleaner',
      'event decorator': 'decorator'
    };
    return aliases[raw] || raw;
  }

  async function resolveServiceCategoryId(service) {
    const target = categoryKey(service);
    const { data, error } = await getClient()
      .from('service_categories')
      .select('id,name,slug')
      .eq('is_active', true);
    if (error) throw new Error('Could not load service categories. Please try again in a moment.');
    const slug = target.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const match = (data || []).find(row =>
      String(row.name || '').toLowerCase().trim() === target ||
      String(row.slug || '').toLowerCase().trim() === slug
    );
    if (!match) throw new Error('This service is not available for online requests yet. Please contact ChefNearby on WhatsApp.');
    return match.id;
  }

  window.ChefNearbySupabase = {
    async submitBooking() {
      const name = value('name');
      const phone = value('phone').replace(/[\s()-]/g, '');
      const area = value('area');
      const city = value('bookingCity') || value('loc') || 'Bengaluru';
      const service = value('bservice') || 'Party Chef';
      const cuisine = value('cuisine');
      const budget = value('budget');
      const notes = value('notes');
      const occasion = value('occasion');
      const date = dateValue();
      const { data: authData } = await getClient().auth.getSession();
      if (!authData.session) throw new Error('Please verify your mobile OTP before sending a booking request.');
      const serviceCategoryId = await resolveServiceCategoryId(service);
      const time = value('bookingTime') || '19:00';
      const rawGuests = value('bguests');
      const guests = guestCount(rawGuests);
      const email = value('email') || null;

      if (!name || !phone || !area) {
        throw new Error('Please enter your name, WhatsApp number and area.');
      }
      if (!/^[+]?\d{10,15}$/.test(phone)) {
        throw new Error('Please enter a valid phone number (10–15 digits).');
      }
      if (date < indiaDate(0)) {
        throw new Error('Please choose today or a future date.');
      }

      const customerNotes = [
        'Website enquiry via ChefNearby',
        'Requested city: ' + city,
        'Requested service: ' + service,
        'Occasion tag: ' + (occasion || 'Other / not specified'),
        'Cuisine: ' + (cuisine || 'Not specified'),
        'Budget: ' + (budget || 'Need a quote'),
        'Guest count entered: ' + (rawGuests || String(guests)),
        notes ? 'Customer requirements: ' + notes : ''
      ].filter(Boolean).join('\n');

      const payload = {
        p_customer_name: name,
        p_customer_phone: phone,
        p_booking_date: date,
        p_start_time: time.length === 5 ? time + ':00' : time,
        p_customer_email: email,
        p_city: city,
        p_locality: area,
        p_service_category_id: serviceCategoryId,
        p_guest_count: guests,
        p_estimated_hours: 1,
        p_selected_dishes: [],
        p_dietary_preferences: cuisine ? [cuisine] : [],
        p_allergy_notes: null,
        p_customer_notes: customerNotes
      };

      const { data, error } = await getClient().rpc('submit_authenticated_website_booking_request', payload);
      if (error) {
        console.error('ChefNearby booking RPC failed:', error);
        if (/function .*submit_website_booking_request.*not found|schema cache/i.test(error.message || '')) {
          throw new Error('Booking database function is not available yet. Please ask the admin to verify the Supabase SQL function.');
        }
        if (/row-level security|permission denied|not authorized/i.test(error.message || '')) {
          throw new Error('Supabase blocked this booking request. Please check the function grants and database permissions.');
        }
        throw new Error('Booking could not be saved: ' + (error.message || 'Unknown database error'));
      }
      if (!data || data.success !== true || !data.booking_id) {
        throw new Error((data && data.message) || 'The booking was not confirmed by the database. Please try again.');
      }

      trackEvent('booking_request_submitted', { service_name: service, city: city, guest_count: guests });
      trackEvent('generate_lead', { lead_type: 'booking_request', service_name: service, city: city });
      const message = 'Hi ChefNearby, I submitted a booking request. Booking ID: ' + data.booking_id +
        '. Name: ' + name + '. Service: ' + service + '. City: ' + city + '. Area: ' + area + '. Date: ' + date +
        '. Time: ' + time + '. Guests: ' + guests + '. Cuisine: ' + (cuisine || 'Not specified') +
        '. Budget: ' + (budget || 'Need a quote') + '. Phone: ' + phone;
      const wa = String(config.whatsapp || '').replace(/\D/g, '');
      return { bookingId: data.booking_id, status: data.booking_status || 'pending',
        offersCreated: Number(data.offers_created || 0),
        whatsappUrl: wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(message) : null };
    },

    async submitProfessionalApplication(application) {
      const item = application || {};
      const name = String(item.name || '').trim();
      const phone = String(item.phone || '').replace(/[\s()-]/g, '');
      const city = String(item.city || '').trim();
      const role = String(item.role || '').trim();
      const experience = String(item.experience || '').trim();
      const speciality = String(item.speciality || '').trim();
      const details = String(item.details || '').trim();
      const serviceAreas = Array.isArray(item.serviceAreas) ? item.serviceAreas : String(item.serviceAreas || '').split(',');
      const preferredLanguages = Array.isArray(item.preferredLanguages) ? item.preferredLanguages : String(item.preferredLanguages || '').split(',');
      const availabilityType = String(item.availabilityType || '').trim();
      const certifications = String(item.certifications || '').trim();
      const portfolioUrl = String(item.portfolioUrl || '').trim();
      const expectedRate = String(item.expectedRate || '').trim();
      const cvFile = item.cvFile || null;
      let cvFilePath = null;
      let cvFileName = null;

      if (!name || !city || !role || !experience || !speciality) {
        throw new Error('Please complete all required professional application fields.');
      }
      if (!/^[+]?\d{10,15}$/.test(phone)) {
        throw new Error('Please enter a valid phone number (10–15 digits).');
      }

      if (cvFile) {
        const extension = String(cvFile.name || '').split('.').pop().toLowerCase();
        const mimeByExtension = { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
        if (!mimeByExtension[extension]) throw new Error('Please upload a PDF, DOC or DOCX CV.');
        if (cvFile.size > 5 * 1024 * 1024) throw new Error('CV must be 5 MB or smaller.');
        const safeName = String(cvFile.name).replace(/[^a-zA-Z0-9._-]/g, '-').slice(-100);
        cvFilePath = crypto.randomUUID() + '/' + Date.now() + '-' + safeName;
        cvFileName = safeName;
        const { error: uploadError } = await getClient().storage.from('chefnearby-cv-private').upload(cvFilePath, cvFile, {
          contentType: mimeByExtension[extension],
          upsert: false
        });
        if (uploadError) throw new Error('CV upload failed: ' + uploadError.message);
      }

      const { error } = await getClient().from('professional_applications').insert({
        full_name: name,
        phone,
        city,
        role,
        experience,
        speciality,
        details: details || null,
        service_areas: serviceAreas.map(x => String(x).trim()).filter(Boolean).slice(0, 20),
        availability_type: availabilityType || null,
        preferred_languages: preferredLanguages.map(x => String(x).trim()).filter(Boolean).slice(0, 10),
        certifications: certifications || null,
        portfolio_url: portfolioUrl || null,
        expected_rate: expectedRate || null,
        cv_file_path: cvFilePath,
        cv_file_name: cvFileName,
        cv_uploaded_at: cvFilePath ? new Date().toISOString() : null
      });
      if (error) {
        console.error('ChefNearby professional application failed:', error);
        throw new Error('Your application could not be saved. Please try again or contact ChefNearby on WhatsApp.');
      }

      trackEvent('partner_application_submitted', { city: city, role: role, has_cv: !!cvFile });
      const message = 'Hi ChefNearby, I submitted a partner application. Name: ' + name +
        '. Phone: ' + phone + '. City: ' + city + '. Role: ' + role +
        '. Experience: ' + experience + '. Speciality: ' + speciality +
        '. Areas: ' + serviceAreas.join(', ') + '. Availability: ' + availabilityType +
        '. Languages: ' + preferredLanguages.join(', ') + '. Expected rate: ' + expectedRate +
        '. Details: ' + (details || 'Not provided');
      const wa = String(config.whatsapp || '').replace(/\D/g, '');
      return { saved: true, whatsappUrl: wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(message) : null };
    },

    async submitEmployerJobRequest(job) {
      const item = job || {};
      const contactName = String(item.contactName || '').trim();
      const businessName = String(item.businessName || '').trim();
      const phone = String(item.phone || '').replace(/[\s()-]/g, '');
      const city = String(item.city || '').trim();
      const role = String(item.role || '').trim();
      const openings = Math.max(1, Math.min(500, Number(item.openings) || 1));
      const salaryRange = String(item.salaryRange || '').trim();
      const jobType = String(item.jobType || '').trim();
      const jobDetails = String(item.jobDetails || '').trim();
      if (!contactName || !city || !role) throw new Error('Please complete your name, city and staff role.');
      if (!/^[+]?\d{10,15}$/.test(phone)) throw new Error('Please enter a valid contact number.');
      const { error } = await getClient().from('employer_job_requests').insert({
        contact_name: contactName,
        business_name: businessName || null,
        phone, city, role, openings,
        salary_range: salaryRange || null,
        job_type: jobType || null,
        job_details: jobDetails || null
      });
      if (error) {
        console.error('ChefNearby employer request failed:', error);
        throw new Error('Your hiring request could not be saved. Please try again.');
      }
      const message = 'Hi ChefNearby, I need to hire staff. Contact: ' + contactName +
        '. Business: ' + (businessName || 'Not specified') + '. Phone: ' + phone +
        '. City: ' + city + '. Role: ' + role + '. Openings: ' + openings +
        '. Salary: ' + (salaryRange || 'Discuss') + '. Job type: ' + (jobType || 'Flexible') +
        '. Details: ' + (jobDetails || 'Not provided');
      const wa = String(config.whatsapp || '').replace(/\D/g, '');
      return { saved: true, whatsappUrl: wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(message) : null };
    }
  };
})();