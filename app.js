// Sam Kitchen AI Operations — application logic
// This file is loaded by index.html.

    // =========================================================================
    // 0. CORE STATE, FORMATTING, NAVIGATION & SECURITY HELPERS
    // =========================================================================
    const STORAGE_KEY = 'sam_kitchen_ai_ops_v1';
    const SHEETS_API_URL = 'https://script.google.com/macros/s/AKfycbyJDQfVcRAjK7YFcKvugXAzewXy6cqFpy0ZWkdVFcjvgI8R8F3FOxKT-F2TYjV-BJ_0/exec';
    const SHEETS_ACCESS_TOKEN = 'SK-2026-SamKitchen-Cloud-9xR4mT7pQ2vN8kL5wZ3cH6jB1fY0sD';
    window.__samCloudBridge = { enabled: false };
    let applyingSheetsState = false;
    let lastSheetsSnapshot = '';
    let lastSheetsWriteAt = 0;

    function sheetsJsonpLoad() {
      return new Promise((resolve, reject) => {
        const callbackName = '__samSheetsCallback_' + Date.now() + '_' + Math.floor(Math.random() * 100000);
        const script = document.createElement('script');
        const timeout = setTimeout(() => { cleanup(); reject(new Error('Google Sheets load timed out')); }, 15000);
        function cleanup() { clearTimeout(timeout); delete window[callbackName]; script.remove(); }
        window[callbackName] = (result) => { cleanup(); resolve(result); };
        script.onerror = () => { cleanup(); reject(new Error('Could not reach Google Sheets')); };
        script.src = SHEETS_API_URL + '?action=load&token=' + encodeURIComponent(SHEETS_ACCESS_TOKEN) + '&callback=' + callbackName + '&_=' + Date.now();
        document.head.appendChild(script);
      });
    }

    async function sheetsSave(snapshot) {
      const body = JSON.stringify({ action: 'save', token: SHEETS_ACCESS_TOKEN, data: snapshot });
      // Apps Script redirects cross-origin POSTs; no-cors sends the write without exposing the response.
      await fetch(SHEETS_API_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body });
      lastSheetsSnapshot = JSON.stringify(snapshot);
      lastSheetsWriteAt = Date.now();
      setCloudStatusBadge('synced', '☁️ Save Sent');
    }

    async function sheetsInitialLoad() {
      setCloudStatusBadge('pending', '☁️ Connecting...');
      try {
        const result = await sheetsJsonpLoad();
        if (!result || !result.ok) throw new Error((result && result.error) || 'Cloud load failed');
        if (result.data && typeof result.data === 'object') {
          applyingSheetsState = true;
          window.__applyRemoteCloudState(result.data);
          applyingSheetsState = false;
          lastSheetsSnapshot = JSON.stringify(result.data);
        } else {
          // First run: seed the new spreadsheet with the app's existing default/local data.
          await sheetsSave(state);
        }
        window.__samCloudBridge.enabled = true;
        setCloudStatusBadge('synced', '☁️ Sheets Connected');
      } catch (error) {
        applyingSheetsState = false;
        window.__samCloudBridge.enabled = false;
        setCloudStatusBadge('error', '☁️ Sheets Error');
        console.error('Sam Kitchen Sheets connection:', error);
      }
    }

    async function sheetsPoll() {
      if (!window.__samCloudBridge.enabled || applyingSheetsState || Date.now() - lastSheetsWriteAt < 8000) return;
      try {
        const result = await sheetsJsonpLoad();
        if (!result || !result.ok || !result.data) return;
        const remoteText = JSON.stringify(result.data);
        const localText = JSON.stringify(state);
        if (remoteText !== localText && remoteText !== lastSheetsSnapshot) {
          applyingSheetsState = true;
          window.__applyRemoteCloudState(result.data);
          applyingSheetsState = false;
          lastSheetsSnapshot = remoteText;
        }
      } catch (error) { console.warn('Sheets refresh failed:', error); }
    }
    const charts = {};
    let pendingSecurityAction = null;
    let toastTimer = null;

    const DEFAULT_STATE = {
      activePage: 'dashboard',
      autoPilot: true,
      logViewMode: 'all',
      sopFilterMode: 'all',
      lastEODSync: null,
      eodSnapshot: null,
      targets: {
        weekTarget: 18000,
        monthTarget: 75000
      },
      wallets: {
        ccLimit: 50000,
        cashReserve: 12000,
        zomatoCredits: 5000
      },
      adsConfig: {
        commissionPct: 22,
        gstOnCommPct: 18,
        extraOrderFee: 5
      },
      menuItems: [
        { id: 'm_1', name: 'Veg Sandwich Combo', category: 'Combos', price: 349, prepCost: 122, charges: 157.05, net: 69.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Veg sandwich + combo sides', steps: '1. Prep sandwich & combo side. 2. Pack hot.' },
        { id: 'm_2', name: 'Paneer Combo', category: 'Combos', price: 369, prepCost: 169, charges: 166.05, net: 33.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Paneer item + combo sides', steps: '1. Prep paneer & sides. 2. Pack hot.' },
        { id: 'm_3', name: 'Chicken Momo Combo', category: 'Combos', price: 369, prepCost: 174, charges: 166.05, net: 28.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Chicken momos + combo sides', steps: '1. Steam/fry momos & sides. 2. Pack with dip.' },
        { id: 'm_4', name: 'Chicken Snack Combo', category: 'Combos', price: 410, prepCost: 187, charges: 184.5, net: 38.5, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Chicken snack + combo sides', steps: '1. Fry crisp & pack with dips.' },
        { id: 'm_5', name: 'Fries + Drink', category: 'Combos', price: 360, prepCost: 162, charges: 162, net: 36, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Fries + beverage', steps: '1. Fry & season fries. 2. Pack with drink.' },
        { id: 'm_6', name: 'Veg Sandwich Combo (349)', category: 'Combos', price: 369, prepCost: 122, charges: 166.05, net: 80.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Veg sandwich combo pack', steps: '1. Toast & assemble combo. 2. Pack.' },
        { id: 'm_7', name: 'Maggie Combo', category: 'Combos', price: 389, prepCost: 180, charges: 175.05, net: 33.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Maggi + combo add-on', steps: '1. Cook masala Maggi & side. 2. Pack.' },
        { id: 'm_8', name: 'Veg Momos (6)', category: 'Momos', price: 169, prepCost: 60, charges: 76.05, net: 32.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Veg momos, chutney', steps: '1. Steam/fry 6 veg momos. 2. Pack with chutney.' },
        { id: 'm_9', name: 'Paneer Momos (6)', category: 'Momos', price: 170, prepCost: 70, charges: 76.5, net: 23.5, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Paneer momos, chutney', steps: '1. Cook 6 paneer momos. 2. Pack with chutney.' },
        { id: 'm_10', name: 'Paneer Tikka (6)', category: 'Momos', price: 199, prepCost: 76, charges: 89.55, net: 33.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Paneer tikka momos, dip', steps: '1. Cook & glaze 6 pcs. 2. Pack.' },
        { id: 'm_11', name: 'Chicken Momos (6)', category: 'Momos', price: 235, prepCost: 100, charges: 105.75, net: 29.25, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Chicken momos, spicy dip', steps: '1. Steam/fry 6 chicken momos. 2. Pack.' },
        { id: 'm_12', name: 'Chicken Cheese (6)', category: 'Momos', price: 239, prepCost: 100, charges: 107.55, net: 31.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Chicken cheese momos, dip', steps: '1. Cook 6 chicken cheese momos. 2. Pack.' },
        { id: 'm_13', name: 'Veg Momos (8)', category: 'Momos', price: 210, prepCost: 80, charges: 94.5, net: 35.5, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Veg momos, chutney', steps: '1. Cook 8 veg momos. 2. Pack.' },
        { id: 'm_14', name: 'Paneer Momos (8)', category: 'Momos', price: 199, prepCost: 70, charges: 89.55, net: 39.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Paneer momos, chutney', steps: '1. Cook 8 paneer momos. 2. Pack.' },
        { id: 'm_15', name: 'Paneer Tikka (8)', category: 'Momos', price: 215, prepCost: 76, charges: 96.75, net: 42.25, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Paneer tikka momos, dip', steps: '1. Cook 8 pcs & pack.' },
        { id: 'm_16', name: 'Chicken Momos (8)', category: 'Momos', price: 269, prepCost: 120, charges: 121.05, net: 27.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Chicken momos, dip', steps: '1. Cook 8 chicken momos. 2. Pack.' },
        { id: 'm_17', name: 'Chicken Cheese (8)', category: 'Momos', price: 279, prepCost: 120, charges: 125.55, net: 33.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Chicken cheese momos, dip', steps: '1. Cook 8 pcs & pack.' },
        { id: 'm_18', name: 'Kurkure Chicken (6)', category: 'Momos', price: 269, prepCost: 115, charges: 121.05, net: 32.95, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: '6 Kurkure chicken momos', steps: '1. Coat & crisp fry. 2. Pack.' },
        { id: 'm_19', name: 'Kurkure Paneer (6)', category: 'Momos', price: 259, prepCost: 115, charges: 116.55, net: 27.45, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: '6 Kurkure paneer momos', steps: '1. Coat & crisp fry. 2. Pack.' },
        { id: 'm_20', name: 'Classic Fries (R)', category: 'Fries', price: 149, prepCost: 60, charges: 67.05, net: 21.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Regular fries, salt/seasoning', steps: '1. Fry crisp & season. 2. Pack.' },
        { id: 'm_21', name: 'Peri Fries (R)', category: 'Fries', price: 169, prepCost: 70, charges: 76.05, net: 22.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Regular fries, peri peri spice', steps: '1. Fry & toss peri peri. 2. Pack.' },
        { id: 'm_22', name: 'Chicken Loaded (R)', category: 'Fries', price: 299, prepCost: 72, charges: 134.55, net: 92.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Fries, chicken topping, sauces', steps: '1. Layer fries, chicken & sauces. 2. Pack.' },
        { id: 'm_23', name: 'Korean Fries (R)', category: 'Fries', price: 279, prepCost: 100, charges: 125.55, net: 53.45, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: 'Fries, Korean glaze/sauce', steps: '1. Fry & glaze. 2. Pack.' },
        { id: 'm_24', name: 'BBQ Loaded (R)', category: 'Fries', price: 320, prepCost: 140, charges: 144, net: 36, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Fries, BBQ sauce & toppings', steps: '1. Assemble BBQ loaded fries. 2. Pack.' },
        { id: 'm_25', name: 'Classic Fries (L)', category: 'Fries', price: 169, prepCost: 67, charges: 76.05, net: 25.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Large fries, seasoning', steps: '1. Fry large batch & season. 2. Pack.' },
        { id: 'm_26', name: 'Peri Fries (L)', category: 'Fries', price: 199, prepCost: 80, charges: 89.55, net: 29.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Large fries, peri peri spice', steps: '1. Fry & toss peri peri. 2. Pack.' },
        { id: 'm_27', name: 'Chicken Loaded (L)', category: 'Fries', price: 329, prepCost: 82, charges: 148.05, net: 98.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Large fries, chicken & sauces', steps: '1. Load fries & chicken. 2. Pack.' },
        { id: 'm_28', name: 'Korean Fries (L)', category: 'Fries', price: 299, prepCost: 110, charges: 134.55, net: 54.45, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: 'Large fries, Korean glaze', steps: '1. Toss in glaze & pack.' },
        { id: 'm_29', name: 'BBQ Loaded (L)', category: 'Fries', price: 345, prepCost: 150, charges: 155.25, net: 39.75, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Large fries, BBQ toppings', steps: '1. Load BBQ toppings & pack.' },
        { id: 'm_30', name: 'Veg Sandwich', category: 'Sandwich', price: 229, prepCost: 60, charges: 103.05, net: 65.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, veg filling, spread', steps: '1. Toast & assemble veg sandwich. 2. Pack.' },
        { id: 'm_31', name: 'Paneer Tikka Sandwich', category: 'Sandwich', price: 229, prepCost: 83, charges: 103.05, net: 42.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, paneer tikka filling', steps: '1. Toast & fill paneer tikka. 2. Pack.' },
        { id: 'm_32', name: 'Chicken Sandwich', category: 'Sandwich', price: 259, prepCost: 85, charges: 116.55, net: 57.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, chicken filling, spread', steps: '1. Toast & fill chicken. 2. Pack.' },
        { id: 'm_33', name: 'Chocolate Sandwich', category: 'Sandwich', price: 180, prepCost: 60, charges: 81, net: 39, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, chocolate spread', steps: '1. Spread chocolate & toast. 2. Pack.' },
        { id: 'm_34', name: 'Peanut Butter Toast', category: 'Sandwich', price: 149, prepCost: 55, charges: 67.05, net: 26.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, peanut butter', steps: '1. Toast & apply peanut butter. 2. Pack.' },
        { id: 'm_35', name: 'Nutty Affair', category: 'Sandwich', price: 169, prepCost: 65, charges: 76.05, net: 27.95, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: 'Bread, nut spread', steps: '1. Toast & assemble. 2. Pack.' },
        { id: 'm_36', name: 'Nutella French Toast', category: 'Sandwich', price: 199, prepCost: 66, charges: 89.55, net: 43.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, egg/milk wash, Nutella', steps: '1. Pan-toast & finish with Nutella. 2. Pack.' },
        { id: 'm_37', name: 'Nutella Toast', category: 'Sandwich', price: 149, prepCost: 55, charges: 67.05, net: 26.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, Nutella', steps: '1. Toast & spread Nutella. 2. Pack.' },
        { id: 'm_38', name: 'Chicken Cheese Sandwich', category: 'Sandwich', price: 299, prepCost: 85, charges: 134.55, net: 79.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, chicken, cheese', steps: '1. Grill with cheese & chicken. 2. Pack.' },
        { id: 'm_39', name: 'Aloo Tikki Sandwich', category: 'Sandwich', price: 219, prepCost: 58, charges: 98.55, net: 62.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, aloo tikki, chutneys', steps: '1. Toast & assemble with tikki. 2. Pack.' },
        { id: 'm_40', name: 'Chilli Cheese Toast', category: 'Sandwich', price: 169, prepCost: 65, charges: 76.05, net: 27.95, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: 'Bread, chilli, cheese', steps: '1. Top with chilli cheese & toast. 2. Pack.' },
        { id: 'm_41', name: 'Korean Street Sandwich', category: 'Sandwich', price: 189, prepCost: 73, charges: 85.05, net: 30.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, egg/veg/sauce glaze', steps: '1. Cook street style & pack.' },
        { id: 'm_42', name: 'peanut butter jam toast', category: 'Sandwich', price: 169, prepCost: 55, charges: 76.05, net: 37.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, peanut butter, jam', steps: '1. Toast & spread PB + jam. 2. Pack.' },
        { id: 'm_43', name: 'Classic Maggi', category: 'Maggie', price: 99, prepCost: 30, charges: 44.55, net: 24.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Maggi noodles, tastemaker', steps: '1. Boil & season Maggi. 2. Pack hot.' },
        { id: 'm_44', name: 'Cheese Loaded Maggi', category: 'Maggie', price: 169, prepCost: 55, charges: 76.05, net: 37.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Maggi, cheese blend', steps: '1. Cook Maggi & melt cheese. 2. Pack.' },
        { id: 'm_45', name: 'Paneer Loaded Maggi', category: 'Maggie', price: 179, prepCost: 67, charges: 80.55, net: 31.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Maggi, paneer cubes', steps: '1. Toss paneer & Maggi. 2. Pack.' },
        { id: 'm_46', name: 'Egg Masala Maggi', category: 'Maggie', price: 179, prepCost: 65, charges: 80.55, net: 33.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Maggi, egg, spices', steps: '1. Scramble egg & fold Maggi. 2. Pack.' },
        { id: 'm_47', name: 'Chicken Loaded Maggi', category: 'Maggie', price: 199, prepCost: 85, charges: 89.55, net: 24.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Maggi, chicken chunks', steps: '1. Cook with chicken & pack.' },
        { id: 'm_48', name: 'Prawns Maggi', category: 'Maggie', price: 235, prepCost: 100, charges: 105.75, net: 29.25, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Maggi, prawns, masala', steps: '1. Cook prawns & Maggi. 2. Pack.' },
        { id: 'm_49', name: 'Corn Cheese Maggi', category: 'Maggie', price: 165, prepCost: 57, charges: 74.25, net: 33.75, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Maggi, sweet corn, cheese', steps: '1. Add corn & cheese. 2. Pack.' },
        { id: 'm_50', name: 'Peri Peri Cheese Maggi', category: 'Maggie', price: 169, prepCost: 57, charges: 76.05, net: 35.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Maggi, peri peri, cheese', steps: '1. Season peri peri & cheese. 2. Pack.' },
        { id: 'm_51', name: 'Indo Veg Maggi', category: 'Maggie', price: 165, prepCost: 57, charges: 74.25, net: 33.75, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Maggi, mixed veggies', steps: '1. Sauté veggies & cook Maggi. 2. Pack.' },
        { id: 'm_52', name: 'Chilli Garlic Maggi', category: 'Maggie', price: 165, prepCost: 60, charges: 74.25, net: 30.75, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Maggi, chilli garlic oil', steps: '1. Toss in chilli garlic & pack.' },
        { id: 'm_53', name: 'Cheese Pops (6)', category: 'Snacks Starters', price: 235, prepCost: 80, charges: 105.75, net: 49.25, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Cheese pops, dip', steps: '1. Fry 6 cheese pops golden. 2. Pack.' },
        { id: 'm_54', name: 'Cheese Pops (8)', category: 'Snacks Starters', price: 259, prepCost: 100, charges: 116.55, net: 42.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Cheese pops, dip', steps: '1. Fry 8 cheese pops golden. 2. Pack.' },
        { id: 'm_55', name: 'Crispy Chicken Nuggets 12', category: 'Snacks Starters', price: 269, prepCost: 80, charges: 121.05, net: 67.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '12 Chicken nuggets, dip', steps: '1. Fry 12 nuggets crisp. 2. Pack.' },
        { id: 'm_56', name: 'Crispy Chicken Nuggets 6', category: 'Snacks Starters', price: 169, prepCost: 50, charges: 76.05, net: 42.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Chicken nuggets, dip', steps: '1. Fry 6 nuggets crisp. 2. Pack.' },
        { id: 'm_57', name: 'BBQ chicken popcorn', category: 'Snacks Starters', price: 210, prepCost: 80, charges: 94.5, net: 35.5, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Chicken popcorn, BBQ glaze', steps: '1. Fry & toss in BBQ glaze. 2. Pack.' },
        { id: 'm_58', name: 'Chicken Cheese Pops (6)', category: 'Snacks Starters', price: 235, prepCost: 98, charges: 105.75, net: 31.25, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Chicken cheese pops', steps: '1. Fry 6 pcs & pack.' },
        { id: 'm_59', name: 'Chicken Cheese Pops (8)', category: 'Snacks Starters', price: 259, prepCost: 114, charges: 116.55, net: 28.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Chicken cheese pops', steps: '1. Fry 8 pcs & pack.' },
        { id: 'm_60', name: 'Chicken Wings', category: 'Snacks Starters', price: 270, prepCost: 106, charges: 121.5, net: 42.5, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Chicken wings, seasoning', steps: '1. Fry crisp & pack.' },
        { id: 'm_61', name: 'Korean sweet Chicken Wings', category: 'Snacks Starters', price: 299, prepCost: 126, charges: 134.55, net: 38.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Chicken wings, sweet Korean glaze', steps: '1. Fry & coat sweet glaze. 2. Pack.' },
        { id: 'm_62', name: 'Korean hot Chicken Wings', category: 'Snacks Starters', price: 299, prepCost: 126, charges: 134.55, net: 38.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Chicken wings, hot Korean glaze', steps: '1. Fry & coat hot glaze. 2. Pack.' },
        { id: 'm_63', name: 'Buffalo Wings', category: 'Snacks Starters', price: 299, prepCost: 126, charges: 134.55, net: 38.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Chicken wings, buffalo sauce', steps: '1. Fry & toss buffalo sauce. 2. Pack.' },
        { id: 'm_64', name: 'Crab Lollipop', category: 'Snacks Starters', price: 349, prepCost: 129, charges: 157.05, net: 62.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Crab lollipops, dip', steps: '1. Fry crisp & pack.' },
        { id: 'm_65', name: 'Fish Fingers', category: 'Snacks Starters', price: 349, prepCost: 129, charges: 157.05, net: 62.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Fish fingers, tartare/dip', steps: '1. Fry golden & pack.' },
        { id: 'm_66', name: 'Chicken Samosa (4)', category: 'Snacks Starters', price: 165, prepCost: 40, charges: 74.25, net: 50.75, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '4 Chicken samosas, chutney', steps: '1. Fry 4 samosas & pack.' },
        { id: 'm_67', name: 'Potato Cheese Shots', category: 'Snacks Starters', price: 260, prepCost: 122, charges: 117, net: 21, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Potato cheese shots, dip', steps: '1. Fry crisp & pack.' },
        { id: 'm_68', name: 'Corn Potato Fingers', category: 'Snacks Starters', price: 189, prepCost: 65, charges: 85.05, net: 38.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Corn potato fingers, dip', steps: '1. Fry golden & pack.' },
        { id: 'm_69', name: 'Veg Upma', category: 'Breakfast', price: 179, prepCost: 60, charges: 80.55, net: 38.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Rava, veggies, tempering', steps: '1. Roast rava & cook with veggies. 2. Pack.' },
        { id: 'm_70', name: 'Semiya Upma', category: 'Breakfast', price: 159, prepCost: 50, charges: 71.55, net: 37.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Semiya, veggies, tempering', steps: '1. Roast & steam semiya upma. 2. Pack.' },
        { id: 'm_71', name: 'Egg Semiya', category: 'Breakfast', price: 179, prepCost: 70, charges: 80.55, net: 28.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Semiya, egg, spices', steps: '1. Cook egg semiya & pack.' },
        { id: 'm_72', name: 'Egg Salad', category: 'Breakfast', price: 210, prepCost: 86, charges: 94.5, net: 29.5, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: 'Boiled eggs, greens, dressing', steps: '1. Toss egg salad & pack.' },
        { id: 'm_73', name: 'Corn Peanut Salad', category: 'Breakfast', price: 199, prepCost: 60, charges: 89.55, net: 49.45, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: 'Corn, roasted peanuts, seasoning', steps: '1. Toss salad & pack.' },
        { id: 'm_74', name: 'Sausage and Cheese', category: 'Pasta', price: 320, prepCost: 120, charges: 144, net: 56, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Pasta, sausage, cheese sauce', steps: '1. Toss pasta with sausage & cheese. 2. Pack.' },
        { id: 'm_75', name: 'Cream Attack White Pasta', category: 'Pasta', price: 279, prepCost: 100, charges: 125.55, net: 53.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Pasta, creamy white sauce, herbs', steps: '1. Simmer white sauce & toss pasta. 2. Pack.' },
        { id: 'm_76', name: 'Prawns Pasta', category: 'Pasta', price: 370, prepCost: 170, charges: 166.5, net: 33.5, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Pasta, prawns, sauce', steps: '1. Cook prawns & toss pasta. 2. Pack.' },
        { id: 'm_77', name: 'Mushroom Pasta', category: 'Pasta', price: 269, prepCost: 100, charges: 121.05, net: 47.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Pasta, mushrooms, sauce', steps: '1. Sauté mushrooms & toss pasta. 2. Pack.' },
        { id: 'm_78', name: 'Red Sauce Pasta', category: 'Pasta', price: 269, prepCost: 100, charges: 121.05, net: 47.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Pasta, arrabbiata/red sauce', steps: '1. Toss pasta in red sauce. 2. Pack.' },
        { id: 'm_79', name: 'Maggi Fusion Bowl', category: 'Maggie', price: 429, prepCost: 200, charges: 193.05, net: 35.95, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: 'Fusion Maggi bowl toppings', steps: '1. Assemble fusion bowl & pack.' },
        { id: 'm_80', name: 'Oreo Shake', category: 'Beverages', price: 199, prepCost: 90, charges: 89.55, net: 19.45, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: 'Oreo cookies, milk, ice cream', steps: '1. Blend & seal sipper.' },
        { id: 'm_81', name: 'Cold Coffee', category: 'Beverages', price: 189, prepCost: 85, charges: 85.05, net: 18.95, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: 'Coffee, milk, sugar/ice', steps: '1. Blend frothy cold coffee & seal.' },
        { id: 'm_82', name: 'Sausage Maggi', category: 'Maggie', price: 210, prepCost: 75, charges: 94.5, net: 40.5, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Maggi, chicken sausages', steps: '1. Cook sausage & Maggi. 2. Pack.' },
        { id: 'm_83', name: 'Chicken Overloaded Nachos', category: 'Snacks Starters', price: 299, prepCost: 82, charges: 134.55, net: 82.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Nachos, chicken, cheese & salsa', steps: '1. Load nachos & pack.' },
        { id: 'm_84', name: 'Chicken Wrap', category: 'Wraps', price: 259, prepCost: 95, charges: 116.55, net: 47.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Tortilla/wrap, chicken, sauces', steps: '1. Roll chicken wrap & grill/pack.' },
        { id: 'm_85', name: 'Chicken Sheekh Kabab Wrap', category: 'Wraps', price: 269, prepCost: 100, charges: 121.05, net: 47.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Wrap, chicken seekh kabab, dip', steps: '1. Roll seekh wrap & pack.' },
        { id: 'm_86', name: 'Aloo Tikki Wrap', category: 'Wraps', price: 239, prepCost: 80, charges: 107.55, net: 51.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Wrap, aloo tikki, sauces', steps: '1. Roll aloo tikki wrap & pack.' },
        { id: 'm_87', name: 'Fries + Paneer Maggi + Drink', category: 'Combos', price: 389, prepCost: 152, charges: 175.05, net: 61.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Fries, paneer Maggi, drink', steps: '1. Prep all 3 combo items & pack.' },
        { id: 'm_88', name: 'Sunset Sip', category: 'Specials', price: 140, prepCost: 50, charges: 63, net: 27, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Citrus/special cooler mix', steps: '1. Mix & seal drink.' },
        { id: 'm_89', name: 'Green Apple Mojito', category: 'Beverages', price: 135, prepCost: 40, charges: 60.75, net: 34.25, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Green apple syrup, mint, soda/lime', steps: '1. Muddle mint & mix mojito.' },
        { id: 'm_90', name: 'Cheese Tomato Sandwich', category: 'Sandwich', price: 159, prepCost: 45, charges: 71.55, net: 42.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, tomato, cheese', steps: '1. Assemble & toast cheese tomato. 2. Pack.' },
        { id: 'm_91', name: 'BBQ Chicken Popcorn', category: 'Snacks Starters', price: 210, prepCost: 80, charges: 94.5, net: 35.5, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Chicken popcorn, BBQ sauce', steps: '1. Fry & toss BBQ popcorn. 2. Pack.' },
        { id: 'm_92', name: 'Chicken Tikka Momos (6)', category: 'Momos', price: 239, prepCost: 100, charges: 107.55, net: 31.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Chicken tikka momos, dip', steps: '1. Cook 6 tikka momos & pack.' },
        { id: 'm_93', name: 'Chicken Tikka Momos (8)', category: 'Momos', price: 279, prepCost: 120, charges: 125.55, net: 33.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Chicken tikka momos, dip', steps: '1. Cook 8 tikka momos & pack.' },
        { id: 'm_94', name: 'Mango Mojito', category: 'Beverages', price: 145, prepCost: 40, charges: 65.25, net: 39.75, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: 'Mango, mint, soda/lime', steps: '1. Mix mango mojito & seal.' },
        { id: 'm_95', name: 'Strawberry Mojito', category: 'Beverages', price: 145, prepCost: 40, charges: 65.25, net: 39.75, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: 'Strawberry, mint, soda/lime', steps: '1. Mix strawberry mojito & seal.' },
        { id: 'm_96', name: 'Iced Tea', category: 'Beverages', price: 145, prepCost: 55, charges: 65.25, net: 24.75, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: 'Tea infusion, lemon/ice', steps: '1. Chill & pack iced tea.' },
        { id: 'm_97', name: 'Chapati (3) + Egg Bhurji', category: 'Combos', price: 199, prepCost: 90, charges: 89.55, net: 19.45, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: '3 Chapatis, masala egg bhurji', steps: '1. Cook bhurji & chapatis. 2. Pack.' },
        { id: 'm_98', name: 'Chicken Tikka Samosa (4)', category: 'Snacks Starters', price: 160, prepCost: 65, charges: 72, net: 23, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '4 Chicken tikka samosas, dip', steps: '1. Fry 4 samosas & pack.' },
        { id: 'm_99', name: 'Chicken Strips (5)', category: 'Snacks Starters', price: 249, prepCost: 100, charges: 112.05, net: 36.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '5 Chicken strips, dip', steps: '1. Fry 5 strips crisp. 2. Pack.' },
        { id: 'm_100', name: 'Hot Strips', category: 'Snacks Starters', price: 279, prepCost: 100, charges: 125.55, net: 53.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Spicy chicken strips, dip', steps: '1. Fry hot strips & pack.' },
        { id: 'm_101', name: 'Sweet Strips', category: 'Snacks Starters', price: 279, prepCost: 100, charges: 125.55, net: 53.45, available: false, zomato: 'Not Available', swiggy: 'Not Available', status: 'APPROVED', materials: 'Sweet glazed strips', steps: '1. Fry & coat sweet glaze. 2. Pack.' },
        { id: 'm_102', name: 'Nugget Box', category: 'Combos', price: 369, prepCost: 160, charges: 166.05, net: 42.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Nuggets box + sides/dips', steps: '1. Fry & assemble nugget box.' },
        { id: 'm_103', name: 'Veg  samosa', category: 'Snacks Starters', price: 165, prepCost: 65, charges: 74.25, net: 25.75, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Veg samosas, chutney', steps: '1. Fry crisp & pack.' },
        { id: 'm_104', name: 'BBQ chicken sandwich', category: 'Sandwich', price: 279, prepCost: 85, charges: 125.55, net: 68.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, BBQ chicken filling', steps: '1. Toast & fill BBQ chicken. 2. Pack.' },
        { id: 'm_105', name: 'ocean mint mojito', category: 'Beverages', price: 135, prepCost: 40, charges: 60.75, net: 34.25, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Blue curacao/ocean mint, mint, lime', steps: '1. Mix ocean mint mojito & seal.' },
        { id: 'm_106', name: 'Coke', category: 'Beverages', price: 20, prepCost: 0, charges: 9, net: 11, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED • Manual Approved', materials: 'Chilled Coke', steps: '1. Check seal & pack.' },
        { id: 'm_107', name: 'Fanta', category: 'Beverages', price: 20, prepCost: 0, charges: 9, net: 11, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED • Manual Approved', materials: 'Chilled Fanta', steps: '1. Check seal & pack.' },
        { id: 'm_108', name: 'Thumsup', category: 'Beverages', price: 20, prepCost: 0, charges: 9, net: 11, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED • Manual Approved', materials: 'Chilled Thumsup', steps: '1. Check seal & pack.' },
        { id: 'm_109', name: 'Sprite', category: 'Beverages', price: 20, prepCost: 0, charges: 9, net: 11, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED • Manual Approved', materials: 'Chilled Sprite', steps: '1. Check seal & pack.' },
        { id: 'm_110', name: 'Chicken peri peri momos 6', category: 'Momos', price: 239, prepCost: 100, charges: 107.55, net: 31.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Chicken peri peri momos', steps: '1. Cook 6 pcs & season peri peri. 2. Pack.' },
        { id: 'm_111', name: 'Chicken peri peri momos 8', category: 'Momos', price: 259, prepCost: 120, charges: 120, net: 19, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Chicken peri peri momos', steps: '1. Cook 8 pcs & season peri peri. 2. Pack.' },
        { id: 'm_112', name: 'Chicken peri peri momos 8 F', category: 'Momos', price: 279, prepCost: 120, charges: 125.55, net: 33.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Fried chicken peri peri momos', steps: '1. Crisp fry 8 pcs & season. 2. Pack.' },
        { id: 'm_113', name: 'Chicken peri peri momos 6 F', category: 'Momos', price: 299, prepCost: 120, charges: 134.55, net: 44.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Fried chicken peri peri momos', steps: '1. Crisp fry 6 pcs & season. 2. Pack.' },
        { id: 'm_114', name: 'Chicken schezwan momos 6', category: 'Momos', price: 239, prepCost: 100, charges: 107.55, net: 31.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Chicken schezwan momos', steps: '1. Cook 6 pcs & toss schezwan. 2. Pack.' },
        { id: 'm_115', name: 'Chicken schezwan momos 6 F', category: 'Momos', price: 279, prepCost: 120, charges: 125.55, net: 33.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Fried chicken schezwan momos', steps: '1. Crisp fry 6 pcs & toss schezwan. 2. Pack.' },
        { id: 'm_116', name: 'Chicken schezwan momos 8 F', category: 'Momos', price: 299, prepCost: 120, charges: 134.55, net: 44.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Fried chicken schezwan momos', steps: '1. Crisp fry 8 pcs & toss schezwan. 2. Pack.' },
        { id: 'm_117', name: 'Chicken schezwan momos 8', category: 'Momos', price: 259, prepCost: 120, charges: 116.55, net: 22.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Chicken schezwan momos', steps: '1. Cook 8 pcs & toss schezwan. 2. Pack.' },
        { id: 'm_118', name: 'Chicken tikka momos 6 F', category: 'Momos', price: 279, prepCost: 100, charges: 125.55, net: 53.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Fried chicken tikka momos', steps: '1. Crisp fry 6 tikka momos & pack.' },
        { id: 'm_119', name: 'Chicken tikka momos 8 F', category: 'Momos', price: 299, prepCost: 120, charges: 134.55, net: 44.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Fried chicken tikka momos', steps: '1. Crisp fry 8 tikka momos & pack.' },
        { id: 'm_120', name: 'hot chilli wings', category: 'Snacks Starters', price: 299, prepCost: 70, charges: 134.55, net: 94.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Chicken wings, hot chilli glaze', steps: '1. Fry crisp & toss hot chilli. 2. Pack.' },
        { id: 'm_121', name: 'Veg sandwich G', category: 'Sandwich', price: 249, prepCost: 60, charges: 112.05, net: 76.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, veg filling, butter', steps: '1. Grill veg sandwich & pack.' },
        { id: 'm_122', name: 'Panner tikka sandwich G', category: 'Sandwich', price: 250, prepCost: 83, charges: 112.5, net: 54.5, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, paneer tikka, butter', steps: '1. Grill paneer tikka sandwich & pack.' },
        { id: 'm_123', name: 'Chicken cheese sandwich G', category: 'Sandwich', price: 310, prepCost: 85, charges: 139.5, net: 85.5, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, chicken, cheese, butter', steps: '1. Grill chicken cheese sandwich & pack.' },
        { id: 'm_124', name: 'Aloo tikka sandwich G', category: 'Sandwich', price: 229, prepCost: 70, charges: 103.05, net: 55.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, aloo tikki, butter', steps: '1. Grill aloo tikki sandwich & pack.' },
        { id: 'm_125', name: 'Chicken sandwich G', category: 'Sandwich', price: 289, prepCost: 85, charges: 130.05, net: 73.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, chicken, butter', steps: '1. Grill chicken sandwich & pack.' },
        { id: 'm_126', name: 'Peanut butter G', category: 'Sandwich', price: 149, prepCost: 55, charges: 67.05, net: 26.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, peanut butter', steps: '1. Grill & pack.' },
        { id: 'm_127', name: 'Korean street style sandwich G', category: 'Sandwich', price: 199, prepCost: 70, charges: 89.55, net: 39.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, Korean street filling', steps: '1. Grill & pack.' },
        { id: 'm_128', name: 'Virgin mojito', category: 'Beverages', price: 130, prepCost: 40, charges: 58.5, net: 31.5, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Mint, lime, soda/sugar', steps: '1. Muddle mint & lime, top with soda.' },
        { id: 'm_129', name: 'Watermelon mojito', category: 'Beverages', price: 135, prepCost: 40, charges: 60.75, net: 34.25, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Watermelon, mint, lime/soda', steps: '1. Mix watermelon mojito & seal.' },
        { id: 'm_130', name: 'Veg broken rava upma', category: 'Breakfast', price: 199, prepCost: 50, charges: 89.55, net: 59.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Broken rava, veggies, tempering', steps: '1. Cook broken rava upma & pack.' },
        { id: 'm_131', name: 'Lemon sevai', category: 'Breakfast', price: 169, prepCost: 40, charges: 76.05, net: 52.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Sevai, lemon juice, tempering', steps: '1. Toss lemon sevai & pack.' },
        { id: 'm_132', name: 'Ragi normal samiya', category: 'Breakfast', price: 189, prepCost: 50, charges: 85.05, net: 53.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Ragi semiya, tempering', steps: '1. Steam & toss ragi semiya. 2. Pack.' },
        { id: 'm_133', name: 'sweet ragi', category: 'Breakfast', price: 199, prepCost: 60, charges: 89.55, net: 49.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Ragi semiya, sweetener/coconut', steps: '1. Prepare sweet ragi & pack.' },
        { id: 'm_134', name: 'chicken fries wrap', category: 'Wraps', price: 275, prepCost: 110, charges: 123.75, net: 41.25, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Wrap, chicken, fries, sauces', steps: '1. Roll chicken & fries wrap. 2. Pack.' },
        { id: 'm_135', name: 'cheese dip', category: 'Dips', price: 25, prepCost: 10, charges: 11.25, net: 3.75, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED • Manual Approved', materials: 'Cheese dip cup', steps: '1. Portion in 25ml dip cup.' },
        { id: 'm_136', name: 'schezwan', category: 'Dips', price: 25, prepCost: 10, charges: 11.25, net: 3.75, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED • Manual Approved', materials: 'Schezwan sauce cup', steps: '1. Portion in 25ml dip cup.' },
        { id: 'm_137', name: 'mayo', category: 'Dips', price: 20, prepCost: 5, charges: 9, net: 6, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED • Manual Approved', materials: 'Mayo dip cup', steps: '1. Portion in 25ml dip cup.' },
        { id: 'm_138', name: 'honey musturd', category: 'Dips', price: 25, prepCost: 10, charges: 11.25, net: 3.75, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED • Manual Approved', materials: 'Honey mustard dip cup', steps: '1. Portion in 25ml dip cup.' },
        { id: 'm_139', name: 'Chicken momo 6 F', category: 'Momos', price: 269, prepCost: 120, charges: 121.05, net: 27.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Fried chicken momos', steps: '1. Crisp fry 6 chicken momos & pack.' },
        { id: 'm_140', name: 'Chicken momo 8 F', category: 'Momos', price: 289, prepCost: 120, charges: 130.05, net: 38.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Fried chicken momos', steps: '1. Crisp fry 8 chicken momos & pack.' },
        { id: 'm_141', name: 'Top ramen cheese curry noddles', category: 'Maggie', price: 175, prepCost: 50, charges: 78.75, net: 46.25, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Top Ramen curry noodles, cheese', steps: '1. Cook curry noodles & melt cheese.' },
        { id: 'm_142', name: 'Tandoori chicken sandwich', category: 'Sandwich', price: 279, prepCost: 85, charges: 125.55, net: 68.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Bread, tandoori chicken filling', steps: '1. Toast & fill tandoori chicken. 2. Pack.' },
        { id: 'm_143', name: 'Chicken cheese momos 6 F', category: 'Momos', price: 259, prepCost: 120, charges: 116.55, net: 22.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Fried chicken cheese momos', steps: '1. Crisp fry 6 pcs & pack.' },
        { id: 'm_144', name: 'Chicken cheese momos 8 F', category: 'Momos', price: 299, prepCost: 120, charges: 134.55, net: 44.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Fried chicken cheese momos', steps: '1. Crisp fry 8 pcs & pack.' },
        { id: 'm_145', name: 'panner momos 6 F', category: 'Momos', price: 179, prepCost: 70, charges: 80.55, net: 28.45, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '6 Fried paneer momos', steps: '1. Crisp fry 6 paneer momos & pack.' },
        { id: 'm_146', name: 'panner momos 8 F', category: 'Momos', price: 209, prepCost: 70, charges: 94.05, net: 44.95, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Fried paneer momos', steps: '1. Crisp fry 8 paneer momos & pack.' },
        { id: 'm_147', name: 'Chicken tortilla fries wrap', category: 'Wraps', price: 275, prepCost: 110, charges: 123.75, net: 41.25, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Tortilla, chicken, fries, sauces', steps: '1. Roll tortilla wrap & pack.' },
        { id: 'm_148', name: 'Mini idly 8p + chicken gravy', category: 'Breakfast', price: 279, prepCost: 0, charges: 0, net: 279, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Mini idlies + chicken gravy', steps: '1. Steam 8 mini idlies & pack with gravy.' },
        { id: 'm_149', name: 'mini idly 8p + fish kolambu', category: 'Breakfast', price: 289, prepCost: 0, charges: 0, net: 289, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Mini idlies + fish kolambu', steps: '1. Steam 8 mini idlies & pack with kolambu.' },
        { id: 'm_150', name: 'Mini ghee podi idly 8p', category: 'Breakfast', price: 220, prepCost: 0, charges: 0, net: 220, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '8 Mini idlies, ghee, podi', steps: '1. Toss 8 mini idlies in ghee & podi. 2. Pack.' },
        { id: 'm_151', name: 'Andhra Pulihora 500 ml', category: 'Rice mixs', price: 135, prepCost: 0, charges: 0, net: 135, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: '500ml Andhra pulihora rice', steps: '1. Pack 500ml pulihora.' },
        { id: 'm_152', name: 'Tomato rice with potato fry', category: 'Rice mixs', price: 135, prepCost: 0, charges: 0, net: 135, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Tomato rice + potato fry', steps: '1. Pack tomato rice & potato fry.' },
        { id: 'm_153', name: 'Curd rice with potato fry', category: 'Rice mixs', price: 115, prepCost: 0, charges: 0, net: 115, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Curd rice + potato fry', steps: '1. Pack curd rice & potato fry.' },
        { id: 'm_154', name: 'Coconut rice', category: 'Rice mixs', price: 135, prepCost: 0, charges: 0, net: 135, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Coconut rice mix', steps: '1. Pack coconut rice.' },
        { id: 'm_155', name: 'lemon rice with potato fry', category: 'Rice mixs', price: 0, prepCost: 0, charges: 0, net: 0, available: true, zomato: 'Available', swiggy: 'Available', status: 'APPROVED', materials: 'Lemon rice + potato fry', steps: '1. Pack lemon rice & potato fry.' }
      ],
      pendingSOPs: [],
      zomatoOrders: [
        { id: 'z_1', orderNo: '9401', date: new Date().toISOString().slice(0, 10), customer: 'Karthik M', items: 'Peri Peri Chicken Wings', price: 240, promo: 'No' },
        { id: 'z_2', orderNo: '9402', date: new Date().toISOString().slice(0, 10), customer: 'Divya R', items: 'Crispy Chicken Momos (6 pcs) + Korean Cheese Sandwich', price: 420, promo: 'Yes' }
      ],
      frozenBatches: [
        { id: 'f_1', name: 'Crispy Chicken Momos', qty: '60 pcs', cost: 420, mfd: '', exp: '', status: 'Active', archived: false }
      ],
      inventoryItems: [
        { id: 'i_1', name: 'Sandwich Boxes paper', mode: 'Out of Stock', qty: '70', cost: 200.00, exp: '', note: 'Old Stock Record • One Time Purchase' },
        { id: 'i_2', name: 'Silver Box (Medium)', mode: 'In Stock', qty: '50', cost: 100.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_3', name: 'Silver Box (Small)', mode: 'In Stock', qty: '50', cost: 100.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_4', name: 'Sauce Bottles (Colored)', mode: 'In Stock', qty: '3', cost: 209.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_5', name: 'Pooja Color Sauce Bottles', mode: 'In Stock', qty: '2', cost: 200.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_6', name: 'Sauce Bottles (Transparent)', mode: 'In Stock', qty: '6', cost: 292.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_7', name: 'Tissues', mode: 'Out of Stock', qty: '3', cost: 60.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_8', name: 'Wooden Forks', mode: 'Out of Stock', qty: '70', cost: 70.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_9', name: 'Wooden Spoons', mode: 'Out of Stock', qty: '70', cost: 70.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_10', name: 'Spice Box Organizer', mode: 'In Stock', qty: '1', cost: 140.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_11', name: 'Momo Steamer', mode: 'In Stock', qty: '1', cost: 604.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_12', name: 'Storage Bags', mode: 'Out of Stock', qty: '10', cost: 206.00, exp: '', note: 'Old Stock Record • One Time Purchase' },
        { id: 'i_13', name: 'Momo Chutney Boxes', mode: 'Out of Stock', qty: '25', cost: 180.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_14', name: 'Sandwich Boxes plastic', mode: 'Out of Stock', qty: '25', cost: 285.00, exp: '', note: 'Sold out • One Time Purchase' },
        { id: 'i_15', name: '500ml round paper bowl', mode: 'Out of Stock', qty: '50', cost: 340.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_16', name: '700ml fries paper box', mode: 'Out of Stock', qty: '50', cost: 300.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_17', name: '500ml fries paper box', mode: 'Out of Stock', qty: '50', cost: 250.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_18', name: 'Burger Cardboard', mode: 'In Stock', qty: '50', cost: 225.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_19', name: '16-20 Cover', mode: 'Out of Stock', qty: '1', cost: 110.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_20', name: 'sauce bottles', mode: 'In Stock', qty: '3', cost: 120.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_21', name: '700ml fries paper box', mode: 'Out of Stock', qty: '50', cost: 300.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_22', name: '500ml fries paper box', mode: 'Out of Stock', qty: '50', cost: 250.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_23', name: 'small covers', mode: 'Out of Stock', qty: '1', cost: 40.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_24', name: '300 ml bottle', mode: 'In Stock', qty: '100', cost: 470.00, exp: '', note: 'Monthly' },
        { id: 'i_25', name: 'delivery for stock', mode: 'Out of Stock', qty: 'one trip', cost: 100.00, exp: '', note: 'Delivery • Monthly' },
        { id: 'i_26', name: 'fokes', mode: 'Out of Stock', qty: '1 set', cost: 70.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_27', name: 'spoons', mode: 'Out of Stock', qty: '1 set', cost: 70.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_28', name: 'small and medium covers', mode: 'Out of Stock', qty: '3 packs', cost: 120.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_29', name: "big papaer covers'", mode: 'Out of Stock', qty: '50', cost: 300.00, exp: '', note: 'Old Stock Record • One Time Purchase' },
        { id: 'i_30', name: 'tissues', mode: 'Out of Stock', qty: '3', cost: 60.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_31', name: 'dusbin covers medium', mode: 'Out of Stock', qty: '1', cost: 60.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_32', name: 'delivery for stock', mode: 'Out of Stock', qty: '1 trip', cost: 100.00, exp: '', note: 'Delivery • Monthly' },
        { id: 'i_33', name: '700ml fries paper box', mode: 'Out of Stock', qty: '50', cost: 300.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_34', name: '500ml fries paper box', mode: 'Out of Stock', qty: '50', cost: 250.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_35', name: 'pasta bowl 500ml', mode: 'Out of Stock', qty: '50', cost: 425.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_36', name: '7 inch pizza boxs', mode: 'In Stock', qty: '50', cost: 200.00, exp: '', note: 'Monthly' },
        { id: 'i_37', name: '16-20 Cover', mode: 'Out of Stock', qty: '1kg', cost: 140.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_38', name: 'Storage Bags', mode: 'Out of Stock', qty: '10', cost: 114.00, exp: '', note: 'Sold out • One Time Purchase' },
        { id: 'i_39', name: 'covers 13 -16', mode: 'Out of Stock', qty: '1kg', cost: 130.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_40', name: 'pan', mode: 'In Stock', qty: '1', cost: 980.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_41', name: 'mixing bowl silver', mode: 'In Stock', qty: '1', cost: 110.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_42', name: 'veggies bowls', mode: 'In Stock', qty: '6', cost: 295.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_43', name: 'cutting board', mode: 'In Stock', qty: '1', cost: 210.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_44', name: '700ml fries paper box', mode: 'Out of Stock', qty: '50', cost: 300.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_45', name: '500ml fries paper box', mode: 'Out of Stock', qty: '100', cost: 500.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_46', name: '16-20 Cover', mode: 'Out of Stock', qty: '1kg', cost: 120.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_47', name: 'delivery for stock', mode: 'Out of Stock', qty: '1', cost: 100.00, exp: '', note: 'Monthly' },
        { id: 'i_48', name: '500ml round paper bowl', mode: 'Out of Stock', qty: '50', cost: 340.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_49', name: 'plaster stand for swiggy', mode: 'In Stock', qty: '1', cost: 300.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_50', name: 'tissues', mode: 'Out of Stock', qty: '3', cost: 30.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_51', name: 'plastic covers', mode: 'Out of Stock', qty: '1kg', cost: 30.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_52', name: '25 ml container', mode: 'Out of Stock', qty: '100', cost: 110.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_53', name: '50 ml container', mode: 'Out of Stock', qty: '50', cost: 80.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_54', name: 'fokes', mode: 'Out of Stock', qty: '2', cost: 80.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_55', name: 'spoons', mode: 'Out of Stock', qty: '2', cost: 80.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_56', name: '2*3 table', mode: 'In Stock', qty: '1', cost: 800.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_57', name: 'rapido', mode: 'Out of Stock', qty: '1', cost: 320.00, exp: '', note: 'Delivery • One Time Purchase' },
        { id: 'i_58', name: 'tissues', mode: 'Out of Stock', qty: '3', cost: 60.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_59', name: '13*16 bags', mode: 'Out of Stock', qty: '260', cost: 2.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_60', name: 'paper covers', mode: 'Out of Stock', qty: '280', cost: 1.00, exp: '', note: 'Sold out • One Time Purchase' },
        { id: 'i_61', name: 'butter knife', mode: 'In Stock', qty: '1', cost: 66.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_62', name: 'plastic spoons long', mode: 'In Stock', qty: '8', cost: 120.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_63', name: 'cheese grater', mode: 'In Stock', qty: '1', cost: 175.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_64', name: 'egg slicer', mode: 'In Stock', qty: '1', cost: 138.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_65', name: 'mixing bowl plastic', mode: 'In Stock', qty: '1', cost: 78.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_66', name: 'transparent tape', mode: 'Out of Stock', qty: '1', cost: 40.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_67', name: 'sticky notes', mode: 'Out of Stock', qty: '2', cost: 80.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_68', name: 'current stove', mode: 'In Stock', qty: '1', cost: 2500.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_69', name: 'chappathi pan', mode: 'In Stock', qty: '1', cost: 1000.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_70', name: 'pasta kadai', mode: 'In Stock', qty: '1', cost: 1500.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_71', name: "maggi box's plastic", mode: 'In Stock', qty: '50', cost: 250.00, exp: '', note: 'Monthly' },
        { id: 'i_72', name: '500 ml box', mode: 'Out of Stock', qty: '100', cost: 500.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_73', name: '700 ml box', mode: 'Out of Stock', qty: '50', cost: 300.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_74', name: 'maggi box paper', mode: 'Out of Stock', qty: '50', cost: 340.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_75', name: '500 ml salad box', mode: 'Out of Stock', qty: '50', cost: 425.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_76', name: 'bread omlet box', mode: 'In Stock', qty: '100', cost: 250.00, exp: '', note: 'Monthly' },
        { id: 'i_77', name: 'delivery for stock', mode: 'Out of Stock', qty: '1', cost: 100.00, exp: '', note: 'Monthly' },
        { id: 'i_78', name: 'sticky notes', mode: 'Out of Stock', qty: '3', cost: 160.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_79', name: 'sauce bottles', mode: 'In Stock', qty: '2', cost: 70.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_80', name: 'sticky notes', mode: 'Out of Stock', qty: '3', cost: 90.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_81', name: 'cutter', mode: 'In Stock', qty: '1', cost: 40.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_82', name: 'wrapping sheets amazon yellow', mode: 'In Stock', qty: '1', cost: 195.00, exp: '', note: 'Monthly' },
        { id: 'i_83', name: 'fokes', mode: 'Out of Stock', qty: '25', cost: 51.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_84', name: '500 ml box', mode: 'Out of Stock', qty: '100', cost: 500.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_85', name: '700 ml box', mode: 'Out of Stock', qty: '50', cost: 300.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_86', name: 'maggi box paper', mode: 'Out of Stock', qty: '50', cost: 340.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_87', name: '25 ml plastic container', mode: 'Out of Stock', qty: '100', cost: 100.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_88', name: '16 * 20 cover', mode: 'Out of Stock', qty: '1 kg', cost: 140.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_89', name: '16 mm fokes', mode: 'Out of Stock', qty: '2 pack', cost: 110.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_90', name: 'delivery for stock', mode: 'Out of Stock', qty: '1', cost: 100.00, exp: '', note: 'Monthly' },
        { id: 'i_91', name: '25ml containers', mode: 'Out of Stock', qty: '100 pcs', cost: 110.17, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_92', name: '13*16 bio bags', mode: 'Out of Stock', qty: '2', cost: 260.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_93', name: 'tissues', mode: 'Out of Stock', qty: '3', cost: 80.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_94', name: 'fokes small', mode: 'Out of Stock', qty: '1', cost: 40.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_95', name: 'maggi paper tub', mode: 'Out of Stock', qty: '100', cost: 680.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_96', name: 'sandwich boxs', mode: 'Out of Stock', qty: '100', cost: 260.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_97', name: '700 ml box', mode: 'Out of Stock', qty: '100', cost: 600.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_98', name: '500ml box', mode: 'Out of Stock', qty: '100', cost: 500.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_99', name: '500 ml brown box', mode: 'Out of Stock', qty: '50', cost: 450.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_100', name: '16*20 bio bag', mode: 'Out of Stock', qty: '2', cost: 260.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_101', name: '25ml dip container', mode: 'Out of Stock', qty: '100', cost: 100.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_102', name: 'delivery for stock', mode: 'Out of Stock', qty: '1', cost: 100.00, exp: '', note: 'Monthly' },
        { id: 'i_103', name: 'fokes', mode: 'Out of Stock', qty: '1', cost: 60.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_104', name: 'fokes', mode: 'Out of Stock', qty: '200', cost: 126.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_105', name: 'sticky notes', mode: 'Out of Stock', qty: '1', cost: 25.00, exp: '', note: 'Sold out • Monthly' },
        { id: 'i_106', name: 'milkshake sipper', mode: 'Out of Stock', qty: '50', cost: 273.76, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_107', name: 'straws', mode: 'Out of Stock', qty: '50', cost: 103.84, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_108', name: '13*16 bio bags', mode: 'Out of Stock', qty: '2', cost: 240.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_109', name: 'tissues', mode: 'Out of Stock', qty: '2', cost: 60.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_110', name: 'chappathi divider', mode: 'In Stock', qty: '25', cost: 275.00, exp: '', note: 'Monthly' },
        { id: 'i_111', name: '500ml Tub', mode: 'Out of Stock', qty: '50', cost: 340.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_112', name: '700 ml Food box`', mode: 'Out of Stock', qty: '50', cost: 300.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_113', name: '500 ml Food Box', mode: 'Out of Stock', qty: '50', cost: 250.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_114', name: '500 ml Brown Box', mode: 'Out of Stock', qty: '50', cost: 500.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_115', name: '25ml', mode: 'Out of Stock', qty: '100', cost: 100.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_116', name: '50ml', mode: 'In Stock', qty: '50', cost: 50.00, exp: '', note: 'Monthly' },
        { id: 'i_117', name: 'delivery', mode: 'Out of Stock', qty: '1', cost: 140.00, exp: '', note: 'Delivery • Monthly' },
        { id: 'i_118', name: 'vim', mode: 'Out of Stock', qty: '5', cost: 120.69, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_119', name: 'vim liquid', mode: 'Out of Stock', qty: '750 ml', cost: 182.48, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_120', name: 'big dustbin covers', mode: 'Out of Stock', qty: '1', cost: 60.83, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_121', name: 'cockroach spray', mode: 'Out of Stock', qty: '400 ml', cost: 173.79, exp: '', note: 'Re-purchase needed • Monthly' },
        { id: 'i_122', name: 'colin spray', mode: 'Out of Stock', qty: '500 ml', cost: 83.93, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_123', name: 'sandwich boxs', mode: 'Out of Stock', qty: '100', cost: 300.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_124', name: '13*16 bio bags', mode: 'Out of Stock', qty: '2', cost: 600.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_125', name: 'fokes', mode: 'Out of Stock', qty: '2', cost: 40.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_126', name: 'tissues', mode: 'Out of Stock', qty: '4', cost: 160.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_127', name: 'maggi pan', mode: 'In Stock', qty: '1', cost: 263.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_128', name: '500ml Tub', mode: 'Out of Stock', qty: '50', cost: 340.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_129', name: '700 ml Food box`', mode: 'Out of Stock', qty: '50', cost: 300.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_130', name: '500 ml Food Box', mode: 'Out of Stock', qty: '50', cost: 250.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_131', name: '500 ml Brown Box', mode: 'Out of Stock', qty: '50', cost: 500.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_132', name: 'delivery for stock', mode: 'Out of Stock', qty: '1', cost: 100.00, exp: '', note: 'Monthly' },
        { id: 'i_133', name: 'colin spray', mode: 'Out of Stock', qty: '500 ml', cost: 120.36, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_134', name: 'sealing clips', mode: 'In Stock', qty: '1', cost: 84.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_135', name: 'momo boxs', mode: 'Out of Stock', qty: '9', cost: 562.00, exp: '', note: 'Old Stock Record • One Time Purchase' },
        { id: 'i_136', name: 'butter paper roll', mode: 'Out of Stock', qty: '1', cost: 167.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_137', name: 'plastic tongs', mode: 'In Stock', qty: '3', cost: 177.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_138', name: 'name stickers', mode: 'In Stock', qty: '1', cost: 90.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_139', name: '500ml Tub', mode: 'Out of Stock', qty: '50', cost: 340.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_140', name: '700 ml Food box`', mode: 'Out of Stock', qty: '50', cost: 300.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_141', name: '500 ml Food Box', mode: 'Out of Stock', qty: '100', cost: 500.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_142', name: 'delivery for stock', mode: 'Out of Stock', qty: '1', cost: 140.00, exp: '', note: 'Monthly' },
        { id: 'i_143', name: 'nuggets paper bag', mode: 'Out of Stock', qty: '100', cost: 326.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_144', name: '10*12 bio bags', mode: 'In Stock', qty: '1 kg', cost: 160.00, exp: '', note: 'Monthly' },
        { id: 'i_145', name: 'tissues', mode: 'Out of Stock', qty: '3', cost: 90.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_146', name: '13*20 bio bags', mode: 'Out of Stock', qty: '1', cost: 120.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_147', name: 'spoons disposible', mode: 'In Stock', qty: '2', cost: 130.00, exp: '', note: 'Monthly' },
        { id: 'i_148', name: 'butter paper', mode: 'Out of Stock', qty: '100 sheets', cost: 105.02, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_149', name: '13*16 bio bags', mode: 'Out of Stock', qty: '100', cost: 180.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_150', name: '13*16 bio bags', mode: 'Out of Stock', qty: '1', cost: 130.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_151', name: 'sandwich box', mode: 'In Stock', qty: '100', cost: 300.00, exp: '', note: 'Monthly' },
        { id: 'i_152', name: 'tissues', mode: 'Out of Stock', qty: '3', cost: 60.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_153', name: 'straws', mode: 'In Stock', qty: '1', cost: 40.00, exp: '', note: 'Monthly' },
        { id: 'i_154', name: '500ml Tub', mode: 'In Stock', qty: '100', cost: 680.00, exp: '', note: 'Monthly' },
        { id: 'i_155', name: '700 ml Food box`', mode: 'In Stock', qty: '50', cost: 300.00, exp: '', note: 'Monthly' },
        { id: 'i_156', name: '500 ml Food Box', mode: 'Out of Stock', qty: '50', cost: 250.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_157', name: '500 ml Brown Box', mode: 'In Stock', qty: '50', cost: 500.00, exp: '', note: 'Monthly' },
        { id: 'i_158', name: 'delivery', mode: 'Out of Stock', qty: '1', cost: 140.00, exp: '', note: 'Monthly' },
        { id: 'i_159', name: 'colin spray', mode: 'Out of Stock', qty: '750 ml', cost: 162.00, exp: '', note: 'Re-purchase needed • Monthly' },
        { id: 'i_160', name: 'fokes', mode: 'Out of Stock', qty: '2', cost: 125.00, exp: '', note: 'Re-purchase needed • Monthly' },
        { id: 'i_161', name: 'spokes', mode: 'In Stock', qty: '2', cost: 176.40, exp: '', note: 'Monthly' },
        { id: 'i_162', name: 'vim', mode: 'Out of Stock', qty: '5', cost: 124.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_163', name: 'vim liquid', mode: 'Out of Stock', qty: '750 ml', cost: 189.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_164', name: 'sauce bottles', mode: 'In Stock', qty: '2', cost: 162.84, exp: '', note: 'One Time Purchase' },
        { id: 'i_165', name: 'vim', mode: 'Out of Stock', qty: '5', cost: 124.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_166', name: 'tissues', mode: 'Out of Stock', qty: '4', cost: 80.00, exp: '', note: 'Re-purchase needed • Monthly' },
        { id: 'i_167', name: '350 ml bottles', mode: 'In Stock', qty: '100', cost: 584.75, exp: '', note: 'Monthly' },
        { id: 'i_168', name: '500 ml Food Box', mode: 'In Stock', qty: '50', cost: 250.00, exp: '', note: 'Monthly' },
        { id: 'i_169', name: '500 ml Brown Box', mode: 'In Stock', qty: '50', cost: 500.00, exp: '', note: 'Monthly' },
        { id: 'i_170', name: '25 ml container', mode: 'In Stock', qty: '100', cost: 100.00, exp: '', note: 'Monthly' },
        { id: 'i_171', name: '16*20 bio bag', mode: 'Out of Stock', qty: '1 kg', cost: 120.00, exp: '', note: 'Old Stock Record • Monthly' },
        { id: 'i_172', name: 'delivery for stock', mode: 'Out of Stock', qty: '1', cost: 140.00, exp: '', note: 'Monthly' },
        { id: 'i_173', name: '500ml Tub', mode: 'In Stock', qty: '50', cost: 340.00, exp: '', note: 'Monthly' },
        { id: 'i_174', name: 'sauce bottles', mode: 'In Stock', qty: '2', cost: 69.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_175', name: 'nuggets paper bag L', mode: 'In Stock', qty: '100', cost: 295.00, exp: '', note: 'Monthly' },
        { id: 'i_176', name: 'nuggets paper bag S', mode: 'In Stock', qty: '100', cost: 279.00, exp: '', note: 'Monthly' },
        { id: 'i_177', name: 'knife sharpner', mode: 'In Stock', qty: '1', cost: 210.00, exp: '', note: 'One Time Purchase' },
        { id: 'i_178', name: '16*20 bio bag', mode: 'In Stock', qty: '1', cost: 130.00, exp: '', note: 'Monthly' },
        { id: 'i_179', name: '500 ml Food Box', mode: 'In Stock', qty: '50', cost: 250.00, exp: '', note: 'Monthly' },
        { id: 'i_180', name: 'white sandwich box', mode: 'In Stock', qty: '100', cost: 250.00, exp: '', note: 'Monthly' },
        { id: 'i_181', name: 'tape transparent', mode: 'In Stock', qty: '1', cost: 75.00, exp: '', note: 'Monthly' },
        { id: 'i_182', name: 'Deep Fryer (Machinery)', mode: 'Lifetime', qty: '1 unit', cost: 3600.00, exp: '', note: 'Condition: New • Service: ₹0' },
        { id: 'i_183', name: 'Cooler Fridge (Machinery)', mode: 'Lifetime', qty: '1 unit', cost: 15148.00, exp: '', note: 'Condition: New • Service: ₹0' },
        { id: 'i_184', name: 'Sandwich Maker (Machinery)', mode: 'Lifetime', qty: '1 unit', cost: 1888.00, exp: '', note: 'Condition: New • Service: ₹0' },
        { id: 'i_185', name: 'Auto Chargers (Machinery)', mode: 'Lifetime', qty: '1 set', cost: 1200.00, exp: '', note: 'Condition: New • Service: ₹0' },
        { id: 'i_186', name: 'Cooler Fridge Installation + Stabilizer (Machinery)', mode: 'Lifetime', qty: '1 set', cost: 3150.00, exp: '', note: 'Condition: New • Service: ₹0' }
      ],
      importantNotes: [
        { id: 'n_1', text: 'Near Divine Mercy Church, Malaiyappa Mudali St, Kelambakkam 603103 — weekend & evening dinner rush peaks 7 PM–10 PM.' },
        { id: 'n_2', text: 'Materials & Machinery imported: 181 material/packaging rows + 5 machinery items (Total Machinery ₹24,986; Delivery/Other ₹1,580).' }
      ],
      zomatoOrders: [],
      frozenBatches: [],
      expenses: [],
      ccRepayments: [],
      zomatoAds: [],
      aiMessages: [
        { sender: 'ai', text: 'Imported your 181 material/packaging items & 5 machinery records into Raw Inventory, and cleared Zomato Sales, Frozen Food, and Daily Log.' }
      ]
    };

    function loadState() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return structuredClone(DEFAULT_STATE);
        const parsed = JSON.parse(raw);
        return {
          ...structuredClone(DEFAULT_STATE),
          ...parsed,
          targets: { ...DEFAULT_STATE.targets, ...(parsed.targets || {}) },
          wallets: { ...DEFAULT_STATE.wallets, ...(parsed.wallets || {}) },
          adsConfig: { ...DEFAULT_STATE.adsConfig, ...(parsed.adsConfig || {}) }
        };
      } catch (err) {
        return structuredClone(DEFAULT_STATE);
      }
    }

    let state = loadState();
    let cloudSaveTimer = null;

    function setCloudStatusBadge(mode, label) {
      const el = document.getElementById('cloud-status-badge');
      if (!el) return;
      el.textContent = label;
      el.className = 'px-3 py-1.5 rounded-xl text-xs font-semibold border ' + (
        mode === 'synced'
          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
          : mode === 'error'
          ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
          : 'bg-white/10 text-slate-300 border-white/10'
      );
    }

    window.__setCloudStatusBadge = setCloudStatusBadge;
    window.__getLocalStateForSeed = () => state;
    window.__applyRemoteCloudState = (remoteData) => {
      const currentPage = state.activePage;
      state = {
        ...structuredClone(DEFAULT_STATE),
        ...remoteData,
        targets: { ...DEFAULT_STATE.targets, ...(remoteData.targets || {}) },
        wallets: { ...DEFAULT_STATE.wallets, ...(remoteData.wallets || {}) },
        adsConfig: { ...DEFAULT_STATE.adsConfig, ...(remoteData.adsConfig || {}) },
        activePage: currentPage || remoteData.activePage || 'dashboard'
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (err) {
        // Ignore storage errors
      }
      renderAll();
      setCloudStatusBadge('synced', '☁️ Cloud Synced');
    };

    function queueCloudSave() {
      if (!window.__samCloudBridge || !window.__samCloudBridge.enabled || applyingSheetsState) return;
      setCloudStatusBadge('pending', '☁️ Saving...');
      if (cloudSaveTimer) clearTimeout(cloudSaveTimer);
      cloudSaveTimer = setTimeout(() => {
        sheetsSave(state).catch((error) => {
          console.error('Sam Kitchen Sheets save:', error);
          setCloudStatusBadge('error', '☁️ Save Failed');
        });
      }, 500);
    }

    function saveState(skipAutoPilot = false) {
      try {
        if (!skipAutoPilot && state.autoPilot) {
          runAutoPilotSilent();
        }
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (err) {
        // Ignore storage quota errors safely
      }
      queueCloudSave();
    }

    function runAutoPilotSilent() {
      const gross = state.zomatoOrders.reduce((s, o) => s + Number(o.price || 0), 0);
      if (gross > 0 && gross >= Number(state.targets.weekTarget || 0)) {
        state.targets.weekTarget = Math.round((gross * 1.1) / 100) * 100;
      }
      if (gross > 0 && gross >= Number(state.targets.monthTarget || 0)) {
        state.targets.monthTarget = Math.round((gross * 1.1) / 100) * 100;
      }
    }

    function toggleAutoPilot() {
      state.autoPilot = !state.autoPilot;
      const btn = document.getElementById('autopilot-toggle-btn');
      if (btn) {
        btn.textContent = state.autoPilot ? '⚡ Auto-Pilot: ON' : '⏸ Auto-Pilot: PAUSED';
        btn.className = state.autoPilot
          ? 'px-3 py-1.5 rounded-lg text-xs font-semibold border transition bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
          : 'px-3 py-1.5 rounded-lg text-xs font-semibold border transition bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200';
      }
      saveState(true);
      showToast(state.autoPilot ? 'Auto-Pilot enabled.' : 'Auto-Pilot paused.', 'info');
    }

    function syncEODSnapshot(silent = false) {
      state.lastEODSync = new Date().toISOString();
      state.eodSnapshot = JSON.parse(JSON.stringify(state));
      saveState(true);
      const lbl = document.getElementById('eod-last-sync-label');
      if (lbl) lbl.textContent = 'Last synced: ' + new Date(state.lastEODSync).toLocaleString();
      if (!silent) showToast('End-of-Day safety snapshot synced.', 'success');
    }

    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function fmtINR(num) {
      const val = Number(num || 0);
      const sign = val < 0 ? '-' : '';
      return sign + '₹' + Math.abs(val).toLocaleString('en-IN', { maximumFractionDigits: 0 });
    }

    function showToast(msg, type = 'info') {
      const banner = document.getElementById('toast-banner');
      const inner = document.getElementById('toast-inner');
      const text = document.getElementById('toast-text');
      if (!banner || !inner || !text) return;
      text.textContent = msg;
      inner.className = 'px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between border shadow-sm ' + (
        type === 'success' ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
        : type === 'error' ? 'bg-red-50 text-red-900 border-red-200'
        : 'bg-stone-900 text-white border-stone-800'
      );
      banner.classList.remove('hidden');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => hideToast(), 3600);
    }

    function hideToast() {
      document.getElementById('toast-banner')?.classList.add('hidden');
    }

    function switchPage(pageId) {
      state.activePage = pageId;
      document.querySelectorAll('.page-section').forEach(sec => {
        sec.classList.toggle('hidden', sec.id !== `page-${pageId}`);
      });
      document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.page === pageId);
      });
      saveState(true);
      if (pageId === 'dashboard') renderDashboard();
      if (pageId === 'zomato') renderZomatoPage();
      if (pageId === 'frozen') renderFrozenPage();
      if (pageId === 'inventory') renderInventoryPage();
      if (pageId === 'dailylog') renderDailyLogPage();
      if (pageId === 'payments') renderPaymentsPage();
      if (pageId === 'ads') renderAdsPage();
      if (pageId === 'materials') renderMaterialsPage();
    }

    function computeWalletStats() {
      const ccLimit = Number(state.wallets?.ccLimit ?? 50000);
      const cashReserve = Number(state.wallets?.cashReserve ?? 12000);
      const zomPool = Number(state.wallets?.zomatoCredits ?? 5000);

      const ccGross = state.expenses
        .filter(e => e.method === 'Credit Card')
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      const repaid = (state.ccRepayments || [])
        .reduce((s, r) => s + Number(r.amount || 0), 0);

      const ccUsed = Math.max(0, ccGross - repaid);
      const ccAvailable = Math.max(0, ccLimit - ccUsed);

      const cashSpent = state.expenses
        .filter(e => e.method === 'Cash')
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      const cashRemaining = Math.max(0, cashReserve - cashSpent);

      const zomSpent = state.expenses
        .filter(e => e.method === 'Zomato Credits')
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      const zomRemaining = Math.max(0, zomPool - zomSpent);

      return { ccLimit, ccUsed, ccAvailable, cashReserve, cashSpent, cashRemaining, zomPool, zomSpent, zomRemaining };
    }

    function computeZomatoAdsAndCommission() {
      const gross = state.zomatoOrders.reduce((s, o) => s + Number(o.price || 0), 0);
      const cfg = state.adsConfig || { commissionPct: 22, gstOnCommPct: 18, extraOrderFee: 5 };
      const baseCommission = gross * (Number(cfg.commissionPct || 0) / 100);
      const gstOnComm = baseCommission * (Number(cfg.gstOnCommPct || 0) / 100);
      const extraFees = state.zomatoOrders.length * Number(cfg.extraOrderFee || 0);
      const totalCommission = baseCommission + gstOnComm + extraFees;

      const adSpend = (state.zomatoAds || []).reduce((s, a) => s + Number(a.spend || 0), 0);
      const attributedOrders = (state.zomatoAds || []).reduce((s, a) => s + Number(a.orders || 0), 0);
      const netAfterCommAndAds = gross - totalCommission - adSpend;
      const roas = adSpend > 0 ? gross / adSpend : 0;

      return { gross, baseCommission, gstOnComm, extraFees, totalCommission, adSpend, attributedOrders, netAfterCommAndAds, roas };
    }

    function computeProjectedProfitForecast() {
      const adsInfo = computeZomatoAdsAndCommission();
      const ordersCount = Math.max(1, state.zomatoOrders.length);
      const avgOrderPrice = adsInfo.gross / ordersCount;

      const menuList = state.menuItems || [];
      const avgPrep = menuList.length
        ? menuList.reduce((s, m) => s + Number(m.prepCost || 0), 0) / menuList.length
        : avgOrderPrice * 0.35;

      const totalPrepEst = avgPrep * state.zomatoOrders.length;
      const currentProfit = adsInfo.netAfterCommAndAds - totalPrepEst;

      const uniqueDates = new Set(state.zomatoOrders.map(o => o.date).filter(Boolean));
      const activeDays = Math.max(1, uniqueDates.size);
      const dailyProfitPace = currentProfit / activeDays;
      const dailyGrossPace = adsInfo.gross / activeDays;

      return [3, 7, 14, 30].map(days => ({
        days,
        label: `Next ${days} Days`,
        projectedProfit: dailyProfitPace * days,
        projectedGross: dailyGrossPace * days
      }));
    }

    // =========================================================================
    // 8H. SOP (WITH PASSWORD 1125 APPROVAL QUEUE, DISCONTINUED & ANALYTICS CHARTS)
    // =========================================================================
    function setSopFilter(mode) {
      state.sopFilterMode = mode;
      ['all', 'active', 'discontinued'].forEach(m => {
        const btn = document.getElementById(`sop-filter-${m}`);
        if (!btn) return;
        btn.className = btn.id === `sop-filter-${mode}`
          ? 'px-2.5 py-1 rounded-lg font-bold bg-stone-900 text-white'
          : 'px-2.5 py-1 rounded-lg font-semibold bg-stone-100 text-stone-700';
      });
      renderMaterialsPage();
    }

    function toggleDishDiscontinued(id, forceDiscontinued = null) {
      const dish = (state.menuItems || []).find(m => m.id === id);
      if (!dish) return;
      const nextDiscontinued = typeof forceDiscontinued === 'boolean'
        ? forceDiscontinued
        : !(dish.discontinued === true || dish.status === 'DISCONTINUED');
      dish.discontinued = nextDiscontinued;
      dish.available = !nextDiscontinued;
      dish.zomato = nextDiscontinued ? 'Discontinued' : 'Available';
      dish.swiggy = nextDiscontinued ? 'Discontinued' : 'Available';
      dish.status = nextDiscontinued ? 'DISCONTINUED' : 'APPROVED';
      saveState();
      renderAll();
      showToast(`${dish.name} marked as ${nextDiscontinued ? 'Discontinued' : 'Active'}.`, 'info');
    }

    function saveMenuItemSOP(e) {
      e.preventDefault();
      const statusSel = document.getElementById('sop-avail-status')?.value || 'Active';
      const isDiscontinued = statusSel === 'Discontinued';
      const item = {
        id: 'sop_' + Date.now(),
        name: document.getElementById('sop-name')?.value.trim(),
        price: Number(document.getElementById('sop-price')?.value || 0),
        prepCost: Number(document.getElementById('sop-cost')?.value || 0),
        compPrice: Number(document.getElementById('sop-comp')?.value || 0),
        discontinued: isDiscontinued,
        available: !isDiscontinued,
        zomato: isDiscontinued ? 'Discontinued' : 'Available',
        swiggy: isDiscontinued ? 'Discontinued' : 'Available',
        materials: document.getElementById('sop-materials')?.value.trim() || '',
        steps: document.getElementById('sop-steps')?.value.trim() || ''
      };
      if (!item.name) return;

      state.pendingSOPs.unshift(item);
      ['sop-name', 'sop-price', 'sop-cost', 'sop-comp', 'sop-materials', 'sop-steps'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
      const stEl = document.getElementById('sop-avail-status');
      if (stEl) stEl.value = 'Active';

      saveState(true);
      renderMaterialsPage();
      showToast(`Submitted "${item.name}" to Pending SOP Approvals (password required).`, 'info');
    }

    function reviewPendingSOP(id, decision) {
      const pending = state.pendingSOPs.find(p => p.id === id);
      if (!pending) return;
      openSecurityModal(
        `${decision === 'approve' ? 'Approve' : 'Decline'} Menu / SOP Change`,
        `Enter authorization password to ${decision} "${pending.name}".`,
        '1125',
        () => {
          state.pendingSOPs = state.pendingSOPs.filter(p => p.id !== id);
          if (decision === 'approve') {
            const idx = state.menuItems.findIndex(m => m.name.toLowerCase() === pending.name.toLowerCase());
            const approvedPayload = {
              ...pending,
              status: pending.discontinued ? 'DISCONTINUED' : 'APPROVED'
            };
            if (idx >= 0) {
              state.menuItems[idx] = { ...state.menuItems[idx], ...approvedPayload };
            } else {
              state.menuItems.unshift(approvedPayload);
            }
            showToast(`Approved "${pending.name}" into SOPs.`, 'success');
          } else {
            showToast(`Declined "${pending.name}".`, 'info');
          }
          saveState();
          renderAll();
        }
      );
    }

    function renderSOPCharts(allItems) {
      if (typeof Chart === 'undefined') return;
      const items = (allItems || []).filter(m => Number(m.price || 0) > 0);

      // 1. High Profit & Low Cost Score: Net margin minus food cost (scaled)
      const rankedHighProfitLowCost = items
        .map(m => {
          const price = Number(m.price || 0);
          const cost = Number(m.prepCost || 0);
          const net = typeof m.net === 'number' && !Number.isNaN(m.net) ? Number(m.net) : (price - cost);
          const score = net - (cost * 0.35);
          return { name: m.name, net, cost, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 7);

      const hpCtx = document.getElementById('sopHighProfitLowCostChart');
      if (hpCtx) {
        if (charts.sopHighProfitLowCost) charts.sopHighProfitLowCost.destroy();
        charts.sopHighProfitLowCost = new Chart(hpCtx, {
          type: 'bar',
          data: {
            labels: rankedHighProfitLowCost.map(x => x.name.slice(0, 18)),
            datasets: [
              {
                label: 'Net Profit ₹',
                data: rankedHighProfitLowCost.map(x => Number(x.net.toFixed(1))),
                backgroundColor: '#059669',
                borderRadius: 6
              },
              {
                label: 'Food Cost ₹',
                data: rankedHighProfitLowCost.map(x => Number(x.cost.toFixed(1))),
                backgroundColor: '#f59e0b',
                borderRadius: 6
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } }
          }
        });
      }

      // 2. Food Cost vs Net Profit (Top 8 by price/margin)
      const top8 = items
        .slice()
        .sort((a, b) => Number(b.price || 0) - Number(a.price || 0))
        .slice(0, 8);

      const cvpCtx = document.getElementById('sopCostVsProfitChart');
      if (cvpCtx) {
        if (charts.sopCostVsProfit) charts.sopCostVsProfit.destroy();
        charts.sopCostVsProfit = new Chart(cvpCtx, {
          type: 'line',
          data: {
            labels: top8.map(x => x.name.slice(0, 15)),
            datasets: [
              {
                label: 'Net Profit ₹',
                data: top8.map(x => {
                  const net = typeof x.net === 'number' && !Number.isNaN(x.net) ? Number(x.net) : (Number(x.price || 0) - Number(x.prepCost || 0));
                  return Number(net.toFixed(1));
                }),
                borderColor: '#ea580c',
                backgroundColor: 'rgba(234, 88, 12, 0.15)',
                fill: true,
                tension: 0.35
              },
              {
                label: 'Food Cost ₹',
                data: top8.map(x => Number(x.prepCost || 0)),
                borderColor: '#1e293b',
                backgroundColor: 'rgba(30, 41, 59, 0.08)',
                fill: false,
                tension: 0.35
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } }
          }
        });
      }

      // 3. Avg Net Margin by Category
      const catMap = {};
      items.forEach(m => {
        const cat = m.category || 'General';
        const net = typeof m.net === 'number' && !Number.isNaN(m.net) ? Number(m.net) : (Number(m.price || 0) - Number(m.prepCost || 0));
        if (!catMap[cat]) catMap[cat] = { sum: 0, count: 0 };
        catMap[cat].sum += net;
        catMap[cat].count += 1;
      });
      const catEntries = Object.entries(catMap)
        .map(([cat, v]) => ({ cat, avgNet: v.sum / Math.max(1, v.count) }))
        .sort((a, b) => b.avgNet - a.avgNet)
        .slice(0, 7);

      const catCtx = document.getElementById('sopCategoryMarginChart');
      if (catCtx) {
        if (charts.sopCategoryMargin) charts.sopCategoryMargin.destroy();
        charts.sopCategoryMargin = new Chart(catCtx, {
          type: 'bar',
          data: {
            labels: catEntries.map(c => c.cat),
            datasets: [{
              label: 'Avg Net Margin ₹',
              data: catEntries.map(c => Number(c.avgNet.toFixed(1))),
              backgroundColor: ['#ea580c', '#d97706', '#059669', '#0284c7', '#7c3aed', '#db2777', '#475569'],
              borderRadius: 6
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } }
          }
        });
      }
    }

    function renderMaterialsPage() {
      const allMenu = state.menuItems || [];
      const discCount = allMenu.filter(m => m.discontinued === true || m.status === 'DISCONTINUED').length;
      const activeCount = allMenu.length - discCount;

      const countBadge = document.getElementById('sop-status-counts');
      if (countBadge) {
        countBadge.textContent = `${activeCount} Active • ${discCount} Discontinued`;
      }

      const pendEl = document.getElementById('sop-pending-list');
      if (pendEl) {
        pendEl.innerHTML = (state.pendingSOPs || []).length
          ? state.pendingSOPs.map(p => `
              <div class="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p class="font-bold text-stone-900">${escapeHtml(p.name)} — Price ${fmtINR(p.price)} • Prep ${fmtINR(p.prepCost)}${p.discontinued ? ' • <span class="text-rose-700">Discontinued</span>' : ''}</p>
                  <p class="text-[11px] text-stone-600">${escapeHtml(p.materials || 'No materials listed')}</p>
                </div>
                <div class="flex items-center gap-2">
                  <button onclick="reviewPendingSOP('${p.id}', 'approve')" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700">Approve</button>
                  <button onclick="reviewPendingSOP('${p.id}', 'decline')" class="px-3 py-1.5 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700">Decline</button>
                </div>
              </div>
            `).join('')
          : '<p class="text-stone-400">No pending menu or SOP changes waiting for review.</p>';
      }

      const filterMode = state.sopFilterMode || 'all';
      const visibleItems = allMenu.filter(m => {
        const isDisc = m.discontinued === true || m.status === 'DISCONTINUED';
        if (filterMode === 'active') return !isDisc;
        if (filterMode === 'discontinued') return isDisc;
        return true;
      });

      const listEl = document.getElementById('sop-list');
      if (listEl) {
        listEl.innerHTML = visibleItems.map(m => {
          const isDisc = m.discontinued === true || m.status === 'DISCONTINUED';
          const margin = typeof m.net === 'number' && !Number.isNaN(m.net)
            ? Number(m.net)
            : (Number(m.price || 0) - Number(m.prepCost || 0));
          return `
            <div class="p-4 rounded-xl border ${isDisc ? 'border-rose-200 bg-rose-50/40 opacity-85' : 'border-stone-200 bg-stone-50/80'} space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 flex-wrap">
                  <p class="font-extrabold text-stone-900">${escapeHtml(m.name)}</p>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${isDisc ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'}">${isDisc ? 'Discontinued' : 'Active'}</span>
                </div>
                <span class="text-xs font-bold ${margin >= 0 ? 'text-emerald-700' : 'text-rose-700'}">Net: ${fmtINR(margin)}</span>
              </div>
              <p class="text-[11px] text-stone-600">Menu Price: <strong>${fmtINR(m.price)}</strong> • Prep Cost: <strong>${fmtINR(m.prepCost)}</strong> • Local Comp: <strong>${fmtINR(m.compPrice || Number(m.price) + 20)}</strong></p>
              ${m.materials ? `<p class="text-[11px] text-stone-700"><strong>Materials:</strong> ${escapeHtml(m.materials)}</p>` : ''}
              ${m.steps ? `<p class="text-[11px] text-stone-500"><strong>SOP:</strong> ${escapeHtml(m.steps)}</p>` : ''}
              <div class="pt-1 flex justify-end">
                <button type="button" onclick="toggleDishDiscontinued('${m.id}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                  isDisc
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                }">${isDisc ? 'Mark Active' : 'Mark Discontinued'}</button>
              </div>
            </div>
          `;
        }).join('');
      }

      renderSOPCharts(allMenu);
    }

    // =========================================================================
    // 8I. KILL SWITCH (2425), EOD RESTORE (0000) & WALLET RESETS
    // =========================================================================
    function openSecurityModal(title, desc, expectedPassword, onSuccess) {
      pendingSecurityAction = { expectedPassword, onSuccess };
      const tEl = document.getElementById('sec-modal-title');
      const dEl = document.getElementById('sec-modal-desc');
      const inp = document.getElementById('sec-password-input');
      const err = document.getElementById('sec-error-msg');
      const modal = document.getElementById('security-modal');
      if (tEl) tEl.textContent = title;
      if (dEl) dEl.textContent = desc;
      if (inp) { inp.value = ''; setTimeout(() => inp.focus(), 50); }
      if (err) err.classList.add('hidden');
      if (modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
    }

    function closeSecurityModal() {
      pendingSecurityAction = null;
      const modal = document.getElementById('security-modal');
      if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
    }

    function confirmSecurityAction() {
      if (!pendingSecurityAction) return;
      const inp = document.getElementById('sec-password-input');
      const err = document.getElementById('sec-error-msg');
      const entered = (inp?.value || '').trim();
      if (entered !== pendingSecurityAction.expectedPassword) {
        if (err) err.classList.remove('hidden');
        return;
      }
      const cb = pendingSecurityAction.onSuccess;
      closeSecurityModal();
      if (typeof cb === 'function') cb();
    }

    function openKillSwitchModal() {
      openSecurityModal(
        'Emergency Kill Switch',
        'Enter password 2425 to wipe orders, frozen batches, raw inventory, expenses, notes, and wallet usage (SOPs remain intact).',
        '2425',
        () => {
          const keptMenu = JSON.parse(JSON.stringify(state.menuItems || []));
          const keptEod = state.eodSnapshot;
          state = {
            ...structuredClone(DEFAULT_STATE),
            menuItems: keptMenu,
            zomatoOrders: [],
            frozenBatches: [],
            inventoryItems: [],
            importantNotes: [],
            expenses: [],
            ccRepayments: [],
            zomatoAds: [],
            pendingSOPs: [],
            eodSnapshot: keptEod,
            activePage: 'killswitch'
          };
          saveState(true);
          renderAll();
          showToast('Kill Switch executed. SOPs preserved.', 'success');
        }
      );
    }

    function openRestoreEODModal() {
      if (!state.eodSnapshot) {
        showToast('No EOD snapshot saved yet. Click "Sync Now" first.', 'info');
        return;
      }
      openSecurityModal(
        'Restore EOD Snapshot',
        'Enter password 0000 to restore your synced End-of-Day safety snapshot.',
        '0000',
        () => {
          state = JSON.parse(JSON.stringify(state.eodSnapshot));
          state.activePage = 'killswitch';
          saveState(true);
          renderAll();
          showToast('Restored End-of-Day snapshot.', 'success');
        }
      );
    }

    function resetSingleWallet(which) {
      if (which === 'cc') {
        state.wallets.ccLimit = 50000;
        state.expenses = state.expenses.filter(e => e.method !== 'Credit Card');
        state.ccRepayments = [];
      } else if (which === 'cash') {
        state.expenses = state.expenses.filter(e => e.method !== 'Cash');
      } else if (which === 'zomato') {
        state.expenses = state.expenses.filter(e => e.method !== 'Zomato Credits');
      }
      saveState(true);
      renderAll();
      showToast('Wallet reset completed.', 'success');
    }

    function clearExpensesOnly() {
      state.expenses = [];
      state.ccRepayments = [];
      saveState(true);
      renderAll();
      showToast('Cleared daily kitchen and house expense logs.', 'success');
    }

    // =========================================================================
    // 8J. AI ASSISTANT DRAWER & COMMANDS
    // =========================================================================
    function toggleAIAssistant(open) {
      const drawer = document.getElementById('ai-drawer');
      if (!drawer) return;
      const shouldOpen = typeof open === 'boolean' ? open : drawer.classList.contains('translate-x-full');
      drawer.classList.toggle('translate-x-full', !shouldOpen);
      renderAIMessages();
    }

    function renderAIMessages() {
      const box = document.getElementById('ai-messages');
      if (!box) return;
      box.innerHTML = (state.aiMessages || []).map(m => `
        <div class="p-3 rounded-xl ${m.sender === 'user' ? 'bg-orange-600 text-white ml-8' : 'bg-stone-100 text-stone-800 mr-6'}">
          ${escapeHtml(m.text)}
        </div>
      `).join('');
      box.scrollTop = box.scrollHeight;
    }

    function runQuickAIPrompt(promptText) {
      const inp = document.getElementById('ai-input');
      if (inp) inp.value = promptText;
      processAICommandText(promptText);
      if (inp) inp.value = '';
    }

    function handleAICommand(e) {
      e.preventDefault();
      const inp = document.getElementById('ai-input');
      const txt = inp?.value.trim();
      if (!txt) return;
      processAICommandText(txt);
      inp.value = '';
    }

    function processAICommandText(txt) {
      state.aiMessages.push({ sender: 'user', text: txt });
      const lower = txt.toLowerCase();
      let reply = '';

      if (lower.startsWith('add note')) {
        const noteTxt = txt.replace(/^add note\s*/i, '').trim() || 'Reminder from AI Assistant';
        state.importantNotes.unshift({ id: 'n_' + Date.now(), text: noteTxt });
        reply = `Pinned note to Dashboard: "${noteTxt}"`;
      } else if (lower.includes('profit') || lower.includes('forecast')) {
        const fc = computeProjectedProfitForecast();
        reply = fc.map(f => `${f.label}: ${fmtINR(f.projectedProfit)} profit`).join(' • ');
      } else if (lower.includes('combo')) {
        const m = state.menuItems || [];
        const a = m[0]?.name || 'Peri Peri Chicken Wings';
        const b = m[1]?.name || 'Crispy Chicken Momos (6 pcs)';
        reply = `Top combo idea: "${a} + ${b}" priced ~8% below sum to lift average order ticket while preserving strong margin.`;
      } else if (lower.includes('ads') || lower.includes('comm')) {
        const info = computeZomatoAdsAndCommission();
        reply = `Gross ${fmtINR(info.gross)}, Commission & fees ${fmtINR(info.totalCommission)}, Ads ${fmtINR(info.adSpend)}, Net after comm & ads ${fmtINR(info.netAfterCommAndAds)}.`;
      } else if (lower.match(/set cash to\s*(\d+)/)) {
        const amt = Number(lower.match(/set cash to\s*(\d+)/)[1]);
        state.wallets.cashReserve = amt;
        reply = `Updated Cash Reserve to ${fmtINR(amt)}.`;
      } else {
        const adsInfo = computeZomatoAdsAndCommission();
        reply = `Sam Kitchen snapshot: ${state.zomatoOrders.length} orders, ${fmtINR(adsInfo.gross)} gross sales, ${fmtINR(adsInfo.netAfterCommAndAds)} net after Zomato commission & ads.`;
      }

      state.aiMessages.push({ sender: 'ai', text: reply });
      saveState();
      renderAll();
      renderAIMessages();
    }

    // =========================================================================
    // 8B. DASHBOARD RENDERER, CHARTS & AUTOMATED GROWTH INSIGHTS
    // =========================================================================
    function buildComboSuggestions() {
      const activeDishes = (state.menuItems || [])
        .filter(m => !(m.discontinued === true || m.status === 'DISCONTINUED') && Number(m.price || 0) > 0)
        .map(m => {
          const price = Number(m.price || 0);
          const cost = Number(m.prepCost || 0);
          const net = typeof m.net === 'number' && !Number.isNaN(m.net) ? Number(m.net) : (price - cost);
          return { ...m, net };
        })
        .sort((a, b) => b.net - a.net);

      if (activeDishes.length < 2) return [];

      const pairs = [
        [activeDishes[0], activeDishes[1]],
        [activeDishes[0], activeDishes[Math.min(2, activeDishes.length - 1)]],
        [activeDishes[1], activeDishes[Math.min(3, activeDishes.length - 1)]]
      ];

      const seen = new Set();
      const combos = [];
      pairs.forEach(([a, b]) => {
        if (!a || !b || a.id === b.id) return;
        const key = [a.id, b.id].sort().join('_');
        if (seen.has(key)) return;
        seen.add(key);

        const combinedPrice = Number(a.price || 0) + Number(b.price || 0);
        const suggestedPrice = Math.round((combinedPrice * 0.92) / 5) * 5;
        const combinedCost = Number(a.prepCost || 0) + Number(b.prepCost || 0);
        const estNet = Number(a.net || 0) + Number(b.net || 0) - Math.max(0, combinedPrice - suggestedPrice);

        combos.push({
          title: `${a.name} + ${b.name}`,
          suggestedPrice,
          estNet,
          marginPct: suggestedPrice > 0 ? Math.round((estNet / suggestedPrice) * 100) : 0,
          costItems: `${a.name} (${fmtINR(a.prepCost)}) + ${b.name} (${fmtINR(b.prepCost)})`
        });
      });

      return combos.slice(0, 3);
    }

    function applyComboToZomatoOrder(comboTitle, suggestedPrice) {
      switchPage('zomato');
      const container = document.getElementById('zom-combo-rows');
      if (container) {
        container.innerHTML = '';
        const parts = String(comboTitle || '').split('+').map(s => s.trim()).filter(Boolean);
        if (parts.length >= 2) {
          parts.forEach(part => {
            addComboRow();
            const rows = [...container.querySelectorAll('.combo-row')];
            const lastRow = rows[rows.length - 1];
            const inp = lastRow?.querySelector('.combo-dish');
            if (inp) {
              inp.value = part;
              onComboDishInput(inp, false);
            }
          });
        } else {
          addComboRow();
        }
      }
      const ovInp = document.getElementById('zom-order-price-override');
      if (ovInp && Number(suggestedPrice) > 0) {
        ovInp.value = Number(suggestedPrice);
      }
      showToast(`Loaded combo "${comboTitle}" into Zomato order builder.`, 'success');
    }

    function renderDashboardCharts(adsInfo, w) {
      if (typeof Chart === 'undefined') return;

      // Sales & Forecast Trend Chart
      const salesCtx = document.getElementById('dashSalesChart');
      if (salesCtx) {
        if (charts.dashSales) charts.dashSales.destroy();
        const ordersChrono = (state.zomatoOrders || []).slice().reverse();
        const labels = ordersChrono.length
          ? ordersChrono.map((o, idx) => `#${o.orderNo || idx + 1}`)
          : ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Target'];
        const cumulative = [];
        let running = 0;
        ordersChrono.forEach(o => {
          running += Number(o.price || 0);
          cumulative.push(running);
        });
        const actualSeries = cumulative.length ? cumulative : [0, 0, 0, 0, 0];
        const targetVal = Number(state.targets?.weekTarget || 18000);
        const forecastSeries = actualSeries.map((_, i, arr) => {
          const step = targetVal / Math.max(1, arr.length - 1);
          return Math.round(step * i);
        });

        charts.dashSales = new Chart(salesCtx, {
          type: 'line',
          data: {
            labels,
            datasets: [
              {
                label: 'Cumulative Sales ₹',
                data: actualSeries,
                borderColor: '#ea580c',
                backgroundColor: 'rgba(234, 88, 12, 0.14)',
                fill: true,
                tension: 0.35
              },
              {
                label: 'Weekly Target Pace ₹',
                data: forecastSeries,
                borderColor: '#059669',
                borderDash: [5, 5],
                fill: false,
                tension: 0.25
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } }
          }
        });
      }

      // Cost Allocation Chart
      const costCtx = document.getElementById('dashCostChart');
      if (costCtx) {
        if (charts.dashCost) charts.dashCost.destroy();
        const kitchenSpend = state.expenses.filter(e => e.type === 'kitchen').reduce((s, e) => s + Number(e.amount || 0), 0);
        const houseSpend = state.expenses.filter(e => e.type === 'house').reduce((s, e) => s + Number(e.amount || 0), 0);
        const invValue = state.inventoryItems.reduce((s, i) => s + Number(i.cost || 0), 0);

        charts.dashCost = new Chart(costCtx, {
          type: 'doughnut',
          data: {
            labels: ['Commission & Ads', 'Kitchen Spend', 'House Spend', 'Materials & Equip.'],
            datasets: [{
              data: [
                Math.max(0, adsInfo.totalCommission + adsInfo.adSpend),
                Math.max(0, kitchenSpend),
                Math.max(0, houseSpend),
                Math.max(0, invValue)
              ],
              backgroundColor: ['#ea580c', '#0f172a', '#f59e0b', '#059669']
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } }
          }
        });
      }
    }

    function renderDashboard() {
      const adsInfo = computeZomatoAdsAndCommission();
      const w = computeWalletStats();
      const menuList = state.menuItems || [];
      const avgPrep = menuList.length
        ? menuList.reduce((s, m) => s + Number(m.prepCost || 0), 0) / menuList.length
        : 0;
      const estPrepTotal = avgPrep * state.zomatoOrders.length;
      const estProfit = adsInfo.netAfterCommAndAds - estPrepTotal;

      const kitchenSpend = state.expenses.filter(e => e.type === 'kitchen').reduce((s, e) => s + Number(e.amount || 0), 0);
      const houseSpend = state.expenses.filter(e => e.type === 'house').reduce((s, e) => s + Number(e.amount || 0), 0);
      const totalSpend = kitchenSpend + houseSpend;

      // Top KPI Cards
      const gsEl = document.getElementById('dash-gross-sales');
      const npEl = document.getElementById('dash-net-payout');
      const epEl = document.getElementById('dash-est-profit');
      const ocEl = document.getElementById('dash-orders-count');
      const tsEl = document.getElementById('dash-total-spend');
      const ccEl = document.getElementById('dash-cc-used');
      const zcEl = document.getElementById('dash-zomato-credits');
      const clEl = document.getElementById('dash-cash-left');

      if (gsEl) gsEl.textContent = fmtINR(adsInfo.gross);
      if (npEl) npEl.textContent = `Net After Comm & Ads: ${fmtINR(adsInfo.netAfterCommAndAds)}`;
      if (epEl) epEl.textContent = fmtINR(estProfit);
      if (ocEl) ocEl.textContent = `${state.zomatoOrders.length} Orders Logged`;
      if (tsEl) tsEl.textContent = fmtINR(totalSpend);
      if (ccEl) ccEl.textContent = `CC Used: ${fmtINR(w.ccUsed)} / ${fmtINR(w.ccLimit)}`;
      if (zcEl) zcEl.textContent = fmtINR(w.zomRemaining);
      if (clEl) clEl.textContent = `Cash Reserve: ${fmtINR(w.cashRemaining)}`;

      // Projected Profit Strip
      const forecast = computeProjectedProfitForecast();
      const paceEl = document.getElementById('dash-proj-runrate');
      const projGrid = document.getElementById('dash-projected-profit');
      if (paceEl) {
        const dailyPace = forecast[0] ? forecast[0].projectedProfit / 3 : 0;
        paceEl.textContent = `Daily Pace: ${fmtINR(dailyPace)}/day`;
      }
      if (projGrid) {
        projGrid.innerHTML = forecast.map(f => `
          <div class="p-3.5 rounded-xl border border-stone-200 bg-stone-50/80">
            <p class="text-[11px] font-bold uppercase tracking-wider text-stone-400">${escapeHtml(f.label)}</p>
            <p class="text-base font-extrabold mt-1 ${f.projectedProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}">${fmtINR(f.projectedProfit)}</p>
            <p class="text-[11px] text-stone-500 mt-0.5">Est. Gross: ${fmtINR(f.projectedGross)}</p>
          </div>
        `).join('');
      }

      // AI Discount & Drop Alerts
      const alertsEl = document.getElementById('dash-ai-alerts');
      if (alertsEl) {
        const oosInv = state.inventoryItems.filter(i => i.mode === 'Out of Stock').slice(0, 3);
        const lowMargin = menuList
          .filter(m => !(m.discontinued === true || m.status === 'DISCONTINUED') && Number(m.price || 0) > 50)
          .map(m => ({ ...m, net: typeof m.net === 'number' ? m.net : (Number(m.price || 0) - Number(m.prepCost || 0)) }))
          .sort((a, b) => a.net - b.net)
          .slice(0, 2);

        const alertCards = [
          ...lowMargin.map(m => `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200"><p class="font-bold text-stone-900">Tight Margin: ${escapeHtml(m.name)}</p><p class="text-[11px] text-stone-600">Net ${fmtINR(m.net)} on ${fmtINR(m.price)} — avoid deep discounts; pair as add-on instead.</p></div>`),
          ...oosInv.map(i => `<div class="p-3 rounded-xl bg-rose-50 border border-rose-200"><p class="font-bold text-stone-900">Out of Stock: ${escapeHtml(i.name)}</p><p class="text-[11px] text-stone-600">Restock before peak rush so matching dishes stay live.</p></div>`)
        ];
        alertsEl.innerHTML = alertCards.length
          ? alertCards.join('')
          : '<p class="text-stone-400">All tracked stock and menu margins look healthy right now.</p>';
      }

      // Location Peak Windows & Price Compare
      const locEl = document.getElementById('dash-location-intel');
      if (locEl) {
        locEl.innerHTML = `
          <div class="p-3 rounded-xl bg-orange-50/70 border border-orange-200">
            <p class="font-bold text-stone-900">Evening Dinner Peak (7:00 PM – 10:00 PM)</p>
            <p class="text-[11px] text-stone-600">Kelambakkam residential & hostel orders surge in evening & weekend slots — pre-portion momos, fries & sandwich fillings by 6:30 PM.</p>
          </div>
          <div class="p-3 rounded-xl bg-stone-50 border border-stone-200">
            <p class="font-bold text-stone-900">Menu Pricing Position</p>
            <p class="text-[11px] text-stone-600">${menuList.length} catalog items active • Focus push on high-net sandwiches, loaded fries & combos.</p>
          </div>
        `;
      }

      // Most Purchased Customers & Top Dishes
      const custEl = document.getElementById('dash-top-customers');
      if (custEl) {
        const custMap = {};
        state.zomatoOrders.forEach(o => {
          const name = String(o.customer || 'Guest').trim() || 'Guest';
          if (!custMap[name]) custMap[name] = { name, count: 0, spent: 0 };
          custMap[name].count += 1;
          custMap[name].spent += Number(o.price || 0);
        });
        const topCust = Object.values(custMap).sort((a, b) => b.spent - a.spent).slice(0, 4);
        custEl.innerHTML = topCust.length
          ? topCust.map(c => `
              <div class="p-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between">
                <div>
                  <p class="font-bold text-stone-900">${escapeHtml(c.name)}</p>
                  <p class="text-[11px] text-stone-500">${c.count} order${c.count > 1 ? 's' : ''}</p>
                </div>
                <span class="font-extrabold text-emerald-700">${fmtINR(c.spent)}</span>
              </div>
            `).join('')
          : '<p class="text-stone-400">Log Zomato orders to see repeat customers here.</p>';
      }

      // Automated High-Profit Combos
      const comboEl = document.getElementById('dash-profit-combos');
      if (comboEl) {
        const combos = buildComboSuggestions();
        comboEl.innerHTML = combos.length
          ? combos.map(c => `
              <div class="p-3 rounded-xl border border-emerald-200 bg-emerald-50/50 flex items-center justify-between gap-2">
                <div>
                  <p class="font-bold text-stone-900">${escapeHtml(c.title)}</p>
                  <p class="text-[11px] text-stone-600">Suggested Combo: <strong>${fmtINR(c.suggestedPrice)}</strong> • Est. Net: <strong class="text-emerald-700">${fmtINR(c.estNet)}</strong> (${c.marginPct}%)</p>
                </div>
                <button type="button" onclick='applyComboToZomatoOrder(${JSON.stringify(c.title)}, ${Number(c.suggestedPrice)})' class="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px] hover:bg-emerald-700 shrink-0">Use Combo</button>
              </div>
            `).join('')
          : '<p class="text-stone-400">Add active menu items in SOP to generate combo ideas.</p>';
      }

      // Automated Revenue Growth Playbook
      const revEl = document.getElementById('dash-revenue-growth');
      if (revEl) {
        const weekTarget = Number(state.targets?.weekTarget || 18000);
        const gap = Math.max(0, weekTarget - adsInfo.gross);
        const tips = [
          gap > 0
            ? `Weekly target gap is ${fmtINR(gap)} — bundle high-margin sandwiches or fries with dips/drinks to raise average order value.`
            : `Weekly Zomato target (${fmtINR(weekTarget)}) achieved — auto-pilot is scaling your +10% next target.`,
          `Promote top net-profit items (like Chicken Loaded Fries, Veg Sandwich Combo, and Crispy Chicken Nuggets) during 7 PM–10 PM peak hours.`,
          `Keep Zomato ad spend aligned with attributed order volume (${infoRoasText(adsInfo.roas)}) and pause low-converting campaigns.`
        ];
        revEl.innerHTML = tips.map(t => `<div class="p-3 rounded-xl bg-orange-50/60 border border-orange-200 text-stone-800">${escapeHtml(t)}</div>`).join('');
      }

      // Nearby Kelambakkam Shops & Matching Competitors
      const shopsEl = document.getElementById('dash-nearby-shops');
      if (shopsEl) {
        shopsEl.innerHTML = `
          <div class="p-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between"><span class="font-semibold text-stone-800">OMR & Kelambakkam Snack Hubs</span><span class="text-[11px] text-stone-500">Momos • Sandwiches • Wraps</span></div>
          <div class="p-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between"><span class="font-semibold text-stone-800">Evening Street & Cafe Counters</span><span class="text-[11px] text-stone-500">Fries • Mojitos • Maggi</span></div>
        `;
      }
      const compEl = document.getElementById('dash-matching-competitors');
      if (compEl) {
        const sampleComp = menuList.slice(0, 3);
        compEl.innerHTML = sampleComp.map(m => {
          const compPrice = Number(m.compPrice || (Number(m.price || 0) + 15));
          return `<div class="p-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between"><span class="font-semibold text-stone-800">${escapeHtml(m.name)}</span><span class="text-[11px] text-stone-600">Sam: <strong>${fmtINR(m.price)}</strong> vs Local ~${fmtINR(compPrice)}</span></div>`;
        }).join('');
      }

      // Recent Zomato Order History
      const zomHistEl = document.getElementById('dash-zomato-history');
      if (zomHistEl) {
        zomHistEl.innerHTML = state.zomatoOrders.length
          ? state.zomatoOrders.slice(0, 6).map(o => `
              <div class="p-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2">
                <div>
                  <p class="font-bold text-stone-900">#${escapeHtml(o.orderNo)} — ${escapeHtml(o.items)}</p>
                  <p class="text-[11px] text-stone-500">${escapeHtml(o.date)} • ${escapeHtml(o.customer || 'Guest')}${o.promo === 'Yes' ? ' • Promo' : ''}</p>
                </div>
                <span class="font-extrabold text-orange-700">${fmtINR(o.price)}</span>
              </div>
            `).join('')
          : '<p class="text-stone-400">No Zomato orders logged yet. Use Zomato Sales & Targets to add orders.</p>';
      }

      // Important Notes Pinned on Dashboard
      const notesEl = document.getElementById('dash-important-notes');
      if (notesEl) {
        notesEl.innerHTML = (state.importantNotes || []).length
          ? state.importantNotes.map(n => `
              <div class="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-stone-800">
                ${escapeHtml(n.text)}
              </div>
            `).join('')
          : '<p class="text-stone-400">No important notes pinned yet.</p>';
      }

      renderDashboardCharts(adsInfo, w);
    }

    function infoRoasText(roas) {
      return Number(roas || 0) > 0 ? `${Number(roas).toFixed(1)}x ROAS` : '0.0x ROAS';
    }

    // =========================================================================
    // 8C. ZOMATO SALES, FROZEN, INVENTORY, DAILY LOG, PAYMENTS & ADS RENDERERS
    // =========================================================================
    function renderComboBuilder() {
      syncQuickMenuDropdown();
      const container = document.getElementById('zom-combo-rows');
      if (!container) return;
      if (!container.children.length) {
        addComboRow();
      } else {
        recalculateComboBuilder();
      }
    }

    function syncQuickMenuDropdown() {
      const sel = document.getElementById('zom-quick-menu-select');
      if (!sel) return;
      const currentVal = sel.value;
      const optionsHtml = (state.menuItems || []).map(m =>
        `<option value="${escapeHtml(m.name)}">${escapeHtml(m.name)} (${escapeHtml(m.category || 'Menu')} • ${fmtINR(m.price)})</option>`
      ).join('');
      sel.innerHTML = `<option value="">-- Choose dish from Zomato Menu (${(state.menuItems || []).length} items) --</option>` + optionsHtml;
      if (currentVal && [...sel.options].some(o => o.value === currentVal)) {
        sel.value = currentVal;
      }
    }

    function selectQuickMenuDish(dishName) {
      const infoEl = document.getElementById('zom-quick-menu-info');
      if (!dishName) {
        if (infoEl) infoEl.textContent = 'Select a dish to load into the active row';
        return;
      }
      const matched = findMenuItemByName(dishName);
      const container = document.getElementById('zom-combo-rows');
      if (container && !container.children.length) {
        addComboRow();
      }
      const rows = container ? [...container.querySelectorAll('.combo-row')] : [];
      const targetRow = rows[rows.length - 1];
      if (targetRow) {
        const inp = targetRow.querySelector('.combo-dish');
        const dd = targetRow.querySelector('.combo-dropdown');
        if (inp) {
          inp.value = matched ? matched.name : dishName;
          onComboDishInput(inp);
        }
        if (dd && matched) {
          dd.value = matched.name;
        }
      }
      if (infoEl && matched) {
        infoEl.textContent = `${matched.name} • Price ${fmtINR(matched.price)} • Cost ${fmtINR(matched.prepCost)} • Net ${fmtINR(matched.net)}`;
      }
    }

    function findMenuItemByName(name) {
      const target = String(name || '').trim().toLowerCase();
      if (!target) return null;
      const list = state.menuItems || [];
      return (
        list.find(m => String(m.name || '').trim().toLowerCase() === target) ||
        list.find(m => matchesPrefixOrWordStart(m.name, target)) ||
        list.find(m => String(m.name || '').trim().toLowerCase().includes(target)) ||
        null
      );
    }

    function matchesPrefixOrWordStart(dishName, query) {
      const q = String(query || '').trim().toLowerCase();
      if (!q) return true;
      const name = String(dishName || '').trim().toLowerCase();
      if (name.startsWith(q)) return true;
      const words = name.split(/[\s()\-+/&,]+/).filter(Boolean);
      return words.some(w => w.startsWith(q));
    }

    function getMatchingMenuItems(query) {
      const q = String(query || '').trim().toLowerCase();
      const list = state.menuItems || [];
      if (!q) return list.slice(0, 25);
      return list.filter(m => matchesPrefixOrWordStart(m.name, q)).slice(0, 25);
    }

    function renderComboMatches(inputEl, openDropdown = true) {
      const row = inputEl?.closest('.combo-row');
      const menuBox = row?.querySelector('.combo-results-menu');
      if (!row || !menuBox) return;
      const matches = getMatchingMenuItems(inputEl.value);
      if (!matches.length) {
        menuBox.innerHTML = `<div class="px-3 py-2 text-[11px] text-stone-400">No menu items starting with "${escapeHtml(inputEl.value.trim())}"</div>`;
      } else {
        menuBox.innerHTML = matches.map(m => `
          <button type="button" onmousedown="event.preventDefault(); pickComboDishFromMenu(this, '${escapeHtml(m.name)}')" class="w-full text-left px-3 py-2 hover:bg-amber-50 flex items-center justify-between gap-2 border-b border-stone-100 last:border-b-0">
            <div>
              <p class="text-xs font-bold text-stone-900">${escapeHtml(m.name)}</p>
              <p class="text-[10px] text-stone-500">${escapeHtml(m.category || 'Menu')} • Cost ${fmtINR(m.prepCost)} • Net ${fmtINR(m.net)}</p>
            </div>
            <span class="text-xs font-extrabold text-orange-700 shrink-0">${fmtINR(m.price)}</span>
          </button>
        `).join('');
      }
      if (openDropdown) {
        menuBox.classList.remove('hidden');
      }
    }

    function pickComboDishFromMenu(btn, dishName) {
      const row = btn?.closest('.combo-row');
      const inp = row?.querySelector('.combo-dish');
      const menuBox = row?.querySelector('.combo-results-menu');
      if (inp) {
        inp.value = dishName;
        onComboDishInput(inp, false);
      }
      if (menuBox) {
        menuBox.classList.add('hidden');
      }
    }

    function onComboDishInput(inputEl, openDropdown = true) {
      const row = inputEl?.closest('.combo-row');
      if (!row) return;
      const matched = findMenuItemByName(inputEl.value);
      const metaEl = row.querySelector('.combo-item-meta');
      if (matched) {
        inputEl.dataset.price = String(Number(matched.price || 0));
        inputEl.dataset.prep = String(Number(matched.prepCost || 0));
        if (metaEl) {
          metaEl.textContent = `${matched.category || 'Menu'} • ${fmtINR(matched.price)} • Cost ${fmtINR(matched.prepCost)} • Net ${fmtINR(matched.net)}`;
        }
      } else {
        inputEl.dataset.price = '0';
        inputEl.dataset.prep = '0';
        if (metaEl) metaEl.textContent = 'Type starting letters/word (e.g. chic) to filter dishes';
      }
      renderComboMatches(inputEl, openDropdown);
      recalculateComboBuilder();
    }

    function addComboRow() {
      const container = document.getElementById('zom-combo-rows');
      if (!container) return;

      const firstItem = (state.menuItems || [])[0] || { name: 'Veg Sandwich Combo', price: 349, prepCost: 122, category: 'Combos', net: 69.95 };
      const row = document.createElement('div');
      row.className = 'flex flex-wrap items-start gap-2 p-2.5 rounded-xl bg-stone-50 border border-stone-200 combo-row relative';
      row.innerHTML = `
        <div class="flex-1 min-w-[240px] relative">
          <input type="text" value="${escapeHtml(firstItem.name)}" data-price="${Number(firstItem.price || 0)}" data-prep="${Number(firstItem.prepCost || 0)}" onfocus="renderComboMatches(this, true)" onblur="setTimeout(() => this.closest('.combo-row')?.querySelector('.combo-results-menu')?.classList.add('hidden'), 140)" oninput="onComboDishInput(this, true)" onchange="onComboDishInput(this, true)" placeholder="Type starting letters/word like 'chic'..." class="combo-dish w-full px-3 py-1.5 text-xs rounded-lg border border-stone-300 bg-white font-semibold" />
          <div class="combo-results-menu hidden absolute left-0 right-0 mt-1 max-h-56 overflow-y-auto rounded-xl bg-white border border-stone-300 shadow-xl z-30"></div>
          <p class="combo-item-meta text-[11px] text-stone-500 mt-1">${escapeHtml(firstItem.category || 'Menu')} • ${fmtINR(firstItem.price)} • Cost ${fmtINR(firstItem.prepCost)} • Net ${fmtINR(firstItem.net)}</p>
        </div>
        <input type="number" min="1" value="1" onchange="recalculateComboBuilder()" oninput="recalculateComboBuilder()" class="combo-qty w-20 px-2.5 py-1.5 text-xs rounded-lg border border-stone-300 bg-white" />
        <button type="button" onclick="removeComboRow(this)" class="px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50">✕</button>
      `;
      container.appendChild(row);
      recalculateComboBuilder();
    }

    function removeComboRow(btn) {
      const container = document.getElementById('zom-combo-rows');
      if (!container || container.children.length <= 1) return;
      btn?.closest('.combo-row')?.remove();
      recalculateComboBuilder();
    }

    function recalculateComboBuilder() {
      const rows = [...document.querySelectorAll('#zom-combo-rows .combo-row')];
      let totalPrice = 0;
      let totalPrep = 0;
      rows.forEach(r => {
        const inp = r.querySelector('.combo-dish');
        const qty = Math.max(1, Number(r.querySelector('.combo-qty')?.value || 1));
        const matched = findMenuItemByName(inp?.value);
        const unitPrice = matched ? Number(matched.price || 0) : Number(inp?.dataset?.price || 0);
        const unitPrep = matched ? Number(matched.prepCost || 0) : Number(inp?.dataset?.prep || 0);
        totalPrice += unitPrice * qty;
        totalPrep += unitPrep * qty;
      });
      const pEl = document.getElementById('zom-auto-price');
      const cEl = document.getElementById('zom-auto-prep');
      if (pEl) pEl.textContent = fmtINR(totalPrice);
      if (cEl) cEl.textContent = fmtINR(totalPrep);
    }

    function addZomatoOrder(e) {
      e.preventDefault();
      const orderNo = document.getElementById('zom-order-no')?.value.trim() || String(Math.floor(1000 + Math.random() * 9000));
      const date = document.getElementById('zom-order-date')?.value || new Date().toISOString().slice(0, 10);
      const customer = document.getElementById('zom-order-customer')?.value.trim() || 'Walk-in / Zomato Guest';
      const promo = document.getElementById('zom-order-promo')?.value || 'No';
      const overrideVal = Number(document.getElementById('zom-order-price-override')?.value || 0);

      const parts = [];
      let autoPrice = 0;
      document.querySelectorAll('#zom-combo-rows .combo-row').forEach(r => {
        const inp = r.querySelector('.combo-dish');
        const matched = findMenuItemByName(inp?.value);
        const dish = matched ? matched.name : (inp?.value?.trim() || 'Dish');
        const qty = Math.max(1, Number(r.querySelector('.combo-qty')?.value || 1));
        const unitPrice = matched ? Number(matched.price || 0) : Number(inp?.dataset?.price || 0);
        autoPrice += unitPrice * qty;
        parts.push(qty > 1 ? `${dish} x${qty}` : dish);
      });

      const finalPrice = overrideVal > 0 ? overrideVal : autoPrice;
      state.zomatoOrders.unshift({
        id: 'z_' + Date.now(),
        orderNo,
        date,
        customer,
        items: parts.join(' + ') || 'Zomato Order',
        price: finalPrice,
        promo
      });

      document.getElementById('zom-order-no').value = '';
      document.getElementById('zom-order-customer').value = '';
      if (document.getElementById('zom-order-price-override')) {
        document.getElementById('zom-order-price-override').value = '';
      }

      saveState();
      renderAll();
      showToast(`Logged Zomato Order #${orderNo} (${fmtINR(finalPrice)}).`, 'success');
    }

    function updateZomatoOrderField(id, field, value) {
      const ord = state.zomatoOrders.find(o => o.id === id);
      if (!ord) return;
      ord[field] = field === 'price' ? Number(value || 0) : value;
      saveState();
      renderAll();
    }

    function deleteZomatoOrder(id) {
      state.zomatoOrders = state.zomatoOrders.filter(o => o.id !== id);
      saveState();
      renderAll();
      showToast('Zomato order removed.', 'info');
    }

    function updateZomatoTarget(period, val) {
      const num = Math.max(0, Number(val || 0));
      if (period === 'week') state.targets.weekTarget = num;
      if (period === 'month') state.targets.monthTarget = num;
      saveState(true);
      renderZomatoPage();
      renderDashboard();
      showToast(`Updated ${period} Zomato target to ${fmtINR(num)}.`, 'success');
    }

    // Renders weekly/monthly Zomato sales targets, slowing items (up to 6), and editable orders table
    function renderZomatoPage() {
      renderComboBuilder();

      const gross = (state.zomatoOrders || []).reduce((s, o) => s + Number(o.price || 0), 0);
      const weekTarget = Number(state.targets?.weekTarget || 18000);
      const monthTarget = Number(state.targets?.monthTarget || 75000);

      const wAct = document.getElementById('zom-week-actual');
      const wNext = document.getElementById('zom-week-next-target');
      const wInp = document.getElementById('zom-week-target-input');
      const wBar = document.getElementById('zom-week-bar');
      const wBadge = document.getElementById('zom-week-badge');

      const weekPct = Math.min(100, Math.round((gross / Math.max(1, weekTarget)) * 100));
      if (wAct) wAct.textContent = fmtINR(gross);
      if (wNext) wNext.textContent = `Next Week Target (+10%): ${fmtINR(Math.round((weekTarget * 1.1) / 100) * 100)}`;
      if (wInp && document.activeElement !== wInp) wInp.value = weekTarget;
      if (wBar) wBar.style.width = `${weekPct}%`;
      if (wBadge) wBadge.textContent = `${weekPct}%`;

      const mAct = document.getElementById('zom-month-actual');
      const mNext = document.getElementById('zom-month-next-target');
      const mInp = document.getElementById('zom-month-target-input');
      const mBar = document.getElementById('zom-month-bar');
      const mBadge = document.getElementById('zom-month-badge');

      const monthPct = Math.min(100, Math.round((gross / Math.max(1, monthTarget)) * 100));
      if (mAct) mAct.textContent = fmtINR(gross);
      if (mNext) mNext.textContent = `Next Month Target (+10%): ${fmtINR(Math.round((monthTarget * 1.1) / 100) * 100)}`;
      if (mInp && document.activeElement !== mInp) mInp.value = monthTarget;
      if (mBar) mBar.style.width = `${monthPct}%`;
      if (mBadge) mBadge.textContent = `${monthPct}%`;

      // Reducing / Slowing Products Analyzer (up to 6 items sold before, not selling now)
      const redEl = document.getElementById('zom-reducing-list');
      if (redEl) {
        const ordersChrono = (state.zomatoOrders || []).slice().reverse();
        const splitIdx = Math.floor(ordersChrono.length / 2);
        const earlierOrders = ordersChrono.slice(0, splitIdx);
        const recentOrders = ordersChrono.slice(splitIdx);

        const matchOrders = (list, dishName) => {
          const target = String(dishName || '').trim().toLowerCase();
          if (!target) return 0;
          return list.reduce((sum, o) => {
            const txt = String(o.items || '').toLowerCase();
            return sum + (txt.includes(target) ? 1 : 0);
          }, 0);
        };

        const slowingCandidates = (state.menuItems || [])
          .map(m => {
            const totalSold = matchOrders(state.zomatoOrders || [], m.name);
            const beforeCount = earlierOrders.length > 0 ? matchOrders(earlierOrders, m.name) : totalSold;
            const nowCount = earlierOrders.length > 0 ? matchOrders(recentOrders, m.name) : 0;
            return {
              name: m.name,
              totalSold,
              beforeCount,
              nowCount,
              drop: beforeCount - nowCount
            };
          })
          .filter(x => x.totalSold > 0 && x.nowCount === 0)
          .sort((a, b) => (b.drop - a.drop) || (b.beforeCount - a.beforeCount))
          .slice(0, 6);

        redEl.innerHTML = slowingCandidates.length
          ? slowingCandidates.map(item => `
              <div class="p-3 rounded-xl border border-amber-200 bg-amber-50/70 flex items-center justify-between">
                <div>
                  <p class="font-bold text-stone-900">${escapeHtml(item.name)}</p>
                  <p class="text-[11px] text-stone-600">Sold before (${item.beforeCount || item.totalSold}) • Not selling now (0)</p>
                </div>
                <span class="text-xs font-extrabold text-amber-800">Stopped</span>
              </div>
            `).join('')
          : '<p class="text-stone-400 col-span-full">No previously sold items have stopped selling yet.</p>';
      }

      // Editable Orders Table
      const tbody = document.getElementById('zom-orders-tbody');
      if (tbody) {
        tbody.innerHTML = (state.zomatoOrders || []).length
          ? state.zomatoOrders.map(o => `
              <tr class="hover:bg-stone-50">
                <td class="py-2 pr-2 font-bold text-stone-900">#${escapeHtml(o.orderNo)}</td>
                <td class="py-2 px-2">
                  <input type="date" value="${escapeHtml(o.date || '')}" onchange="updateZomatoOrderField('${o.id}', 'date', this.value)" class="px-2 py-1 text-xs rounded border border-stone-200 bg-white" />
                </td>
                <td class="py-2 px-2">
                  <input type="text" value="${escapeHtml(o.customer || '')}" onchange="updateZomatoOrderField('${o.id}', 'customer', this.value)" class="w-32 px-2 py-1 text-xs rounded border border-stone-200 bg-white" />
                </td>
                <td class="py-2 px-2">
                  <input type="text" value="${escapeHtml(o.items || '')}" onchange="updateZomatoOrderField('${o.id}', 'items', this.value)" class="w-48 px-2 py-1 text-xs rounded border border-stone-200 bg-white" />
                </td>
                <td class="py-2 px-2">
                  <input type="number" step="0.01" value="${Number(o.price || 0)}" onchange="updateZomatoOrderField('${o.id}', 'price', this.value)" class="w-24 px-2 py-1 text-xs rounded border border-stone-200 bg-white font-semibold" />
                </td>
                <td class="py-2 px-2">
                  <select onchange="updateZomatoOrderField('${o.id}', 'promo', this.value)" class="px-2 py-1 text-xs rounded border border-stone-200 bg-white">
                    <option value="No" ${o.promo !== 'Yes' ? 'selected' : ''}>No</option>
                    <option value="Yes" ${o.promo === 'Yes' ? 'selected' : ''}>Yes</option>
                  </select>
                </td>
                <td class="py-2 pl-2 text-right">
                  <button type="button" onclick="deleteZomatoOrder('${o.id}')" class="px-2.5 py-1 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50">Delete</button>
                </td>
              </tr>
            `).join('')
          : '<tr><td colspan="7" class="py-4 text-center text-stone-400">No Zomato orders logged yet.</td></tr>';
      }
    }

    // =========================================================================
    // 8D. FROZEN FOOD TRACKER
    // =========================================================================
    function addFrozenBatch(e) {
      e.preventDefault();
      const name = document.getElementById('frozen-name')?.value.trim();
      const qty = document.getElementById('frozen-qty')?.value.trim();
      const cost = Number(document.getElementById('frozen-cost')?.value || 0);
      const mfd = document.getElementById('frozen-mfd')?.value || '';
      const exp = document.getElementById('frozen-exp')?.value || '';
      if (!name) return;

      // Archive older batch with same name when a fresh batch arrives
      state.frozenBatches.forEach(b => {
        if (b.name.toLowerCase() === name.toLowerCase() && !b.archived) {
          b.archived = true;
          b.status = 'Finished / Replaced';
        }
      });

      state.frozenBatches.unshift({
        id: 'f_' + Date.now(),
        name,
        qty,
        cost,
        mfd,
        exp,
        status: 'Active',
        archived: false
      });

      document.getElementById('frozen-name').value = '';
      document.getElementById('frozen-qty').value = '';
      document.getElementById('frozen-cost').value = '';
      document.getElementById('frozen-mfd').value = '';
      document.getElementById('frozen-exp').value = '';

      saveState();
      renderFrozenPage();
      showToast(`Added frozen batch "${name}".`, 'success');
    }

    function setFrozenStatus(id, status) {
      const b = state.frozenBatches.find(x => x.id === id);
      if (!b) return;
      b.status = status;
      if (status === 'Out of Stock' || status === 'No Longer Available' || status === 'Finished / Replaced') {
        b.archived = true;
      } else {
        b.archived = false;
      }
      saveState();
      renderFrozenPage();
    }

    function renderFrozenPage() {
      const showArchived = Boolean(document.getElementById('frozen-show-archived')?.checked);
      const active = state.frozenBatches.filter(b => !b.archived);
      const totalVal = state.frozenBatches.reduce((s, b) => s + Number(b.cost || 0), 0);
      const oosCount = state.frozenBatches.filter(b => b.status === 'Out of Stock' || b.status === 'No Longer Available').length;

      const aEl = document.getElementById('frozen-active-count');
      const vEl = document.getElementById('frozen-total-value');
      const oEl = document.getElementById('frozen-oos-count');
      if (aEl) aEl.textContent = `${active.length} Batches`;
      if (vEl) vEl.textContent = fmtINR(totalVal);
      if (oEl) oEl.textContent = `${oosCount} Items`;

      const listEl = document.getElementById('frozen-list');
      if (!listEl) return;
      const rows = showArchived ? state.frozenBatches : active;
      listEl.innerHTML = rows.length ? rows.map(b => `
        <div class="p-3.5 rounded-xl border border-stone-200 bg-stone-50/80 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="font-bold text-stone-900">${escapeHtml(b.name)} <span class="text-xs font-semibold text-stone-500">(${escapeHtml(b.qty)})</span></p>
            <p class="text-[11px] text-stone-500">Cost: <strong class="text-stone-800">${fmtINR(b.cost)}</strong> • MFD: ${escapeHtml(b.mfd || '—')} • EXP: ${escapeHtml(b.exp || '—')} • Status: <strong>${escapeHtml(b.status)}</strong></p>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <button onclick="setFrozenStatus('${b.id}', 'Active')" class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">Active</button>
            <button onclick="setFrozenStatus('${b.id}', 'Out of Stock')" class="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-semibold">Out of Stock</button>
            <button onclick="setFrozenStatus('${b.id}', 'No Longer Available')" class="px-2.5 py-1 rounded-lg bg-stone-200 text-stone-700 font-semibold">No Longer Available</button>
            <button onclick="deleteFrozenBatch('${b.id}')" class="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 font-semibold hover:bg-red-100">Delete</button>
          </div>
        </div>
      `).join('') : '<p class="text-stone-400">No active frozen batches. Toggle history above to inspect old batches.</p>';
    }

    function deleteFrozenBatch(id) {
      const target = state.frozenBatches.find(x => x.id === id);
      state.frozenBatches = state.frozenBatches.filter(x => x.id !== id);
      saveState();
      renderFrozenPage();
      showToast(`Deleted frozen batch${target ? ` "${target.name}"` : ''}.`, 'info');
    }

    // =========================================================================
    // 8E. RAW INVENTORY & IMPORTANT NOTES
    // =========================================================================
    function addInventoryItem(e) {
      e.preventDefault();
      const name = document.getElementById('inv-name')?.value.trim();
      const mode = document.getElementById('inv-mode')?.value || 'In Stock';
      const qty = document.getElementById('inv-qty')?.value.trim();
      const cost = Number(document.getElementById('inv-cost')?.value || 0);
      const exp = document.getElementById('inv-exp')?.value || '';
      if (!name) return;

      state.inventoryItems.unshift({
        id: 'i_' + Date.now(),
        name,
        mode,
        qty,
        cost,
        exp
      });

      document.getElementById('inv-name').value = '';
      document.getElementById('inv-qty').value = '';
      document.getElementById('inv-cost').value = '';
      document.getElementById('inv-exp').value = '';

      saveState();
      renderAll();
      showToast(`Added "${name}" (${mode}) to Raw Inventory.`, 'success');
    }

    function cycleInventoryMode(id) {
      const item = state.inventoryItems.find(i => i.id === id);
      if (!item) return;
      const order = ['In Stock', 'Out of Stock', 'Lifetime'];
      const next = order[(order.indexOf(item.mode) + 1) % order.length];
      item.mode = next;
      saveState();
      renderInventoryPage();
    }

    function setInventoryMode(id, mode) {
      const item = state.inventoryItems.find(i => i.id === id);
      if (!item) return;
      item.mode = mode;
      saveState();
      renderInventoryPage();
      showToast(`Marked "${item.name}" as ${mode}.`, 'info');
    }

    function deleteInventoryItem(id) {
      const target = state.inventoryItems.find(i => i.id === id);
      state.inventoryItems = state.inventoryItems.filter(i => i.id !== id);
      saveState();
      renderAll();
      showToast(`Deleted inventory item${target ? ` "${target.name}"` : ''}.`, 'info');
    }

    function addImportantNote(e) {
      e.preventDefault();
      const inp = document.getElementById('note-input');
      const txt = inp?.value.trim();
      if (!txt) return;
      state.importantNotes.unshift({ id: 'n_' + Date.now(), text: txt });
      inp.value = '';
      saveState();
      renderAll();
      showToast('Pinned note to Dashboard.', 'success');
    }

    function deleteImportantNote(id) {
      state.importantNotes = state.importantNotes.filter(n => n.id !== id);
      saveState();
      renderAll();
    }

    function renderInventoryPage() {
      const totalSpend = state.inventoryItems.reduce((s, i) => s + Number(i.cost || 0), 0);
      const tEl = document.getElementById('inv-total-spend');
      const cEl = document.getElementById('inv-active-count');
      const nEl = document.getElementById('inv-notes-count');
      if (tEl) tEl.textContent = fmtINR(totalSpend);
      if (cEl) cEl.textContent = `${state.inventoryItems.length} Items`;
      if (nEl) nEl.textContent = `${state.importantNotes.length} Notes`;

      const listEl = document.getElementById('inv-list');
      if (listEl) {
        listEl.innerHTML = state.inventoryItems.map(i => `
          <div class="p-3.5 rounded-xl border border-stone-200 bg-stone-50/80 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p class="font-bold text-stone-900">${escapeHtml(i.name)} <span class="text-xs font-normal text-stone-500">(${escapeHtml(i.qty)})</span></p>
              <p class="text-[11px] text-stone-500">Payment Recorded: <strong class="text-stone-800">${fmtINR(i.cost)}</strong>${i.exp ? ' • Exp: ' + escapeHtml(i.exp) : ''}</p>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <button onclick="setInventoryMode('${i.id}', 'In Stock')" class="px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                i.mode === 'In Stock' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              }">In Stock</button>
              <button onclick="setInventoryMode('${i.id}', 'Out of Stock')" class="px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                i.mode === 'Out of Stock' ? 'bg-amber-600 text-white border-amber-600' : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
              }">Out of Stock</button>
              <button onclick="setInventoryMode('${i.id}', 'Lifetime')" class="px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                i.mode === 'Lifetime' ? 'bg-stone-900 text-white border-stone-900' : 'bg-stone-200 text-stone-800 border-stone-300 hover:bg-stone-300'
              }">Lifetime</button>
              <button onclick="deleteInventoryItem('${i.id}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold border bg-red-50 text-red-700 border-red-200 hover:bg-red-100">Delete</button>
            </div>
          </div>
        `).join('');
      }

      const notesEl = document.getElementById('inv-notes-list');
      if (notesEl) {
        notesEl.innerHTML = state.importantNotes.map(n => `
          <div class="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between gap-2">
            <span class="text-stone-800">${escapeHtml(n.text)}</span>
            <button onclick="deleteImportantNote('${n.id}')" class="text-xs font-bold text-red-600 hover:underline">Remove</button>
          </div>
        `).join('');
      }
    }

    // =========================================================================
    // 8F. DAILY LOG, WALLETS & HOUSE EXPENSES
    // =========================================================================
    function updateWalletConfig(key, val) {
      state.wallets[key] = Math.max(0, Number(val || 0));
      saveState(true);
      renderAll();
      showToast('Updated wallet balance/limit.', 'success');
    }

    function addExpenseEntry(e, type) {
      e.preventDefault();
      const prefix = type === 'kitchen' ? 'kit' : 'house';
      const item = document.getElementById(`${prefix}-item`)?.value.trim();
      const date = document.getElementById(`${prefix}-date`)?.value || new Date().toISOString().slice(0, 10);
      const amount = Number(document.getElementById(`${prefix}-amount`)?.value || 0);
      const method = document.getElementById(`${prefix}-method`)?.value || 'Cash';
      const source = document.getElementById(`${prefix}-source`)?.value.trim() || (type === 'kitchen' ? 'Kitchen' : 'House');
      if (!item || amount <= 0) return;

      state.expenses.unshift({
        id: 'e_' + Date.now(),
        type,
        item,
        date,
        amount,
        method,
        source
      });

      document.getElementById(`${prefix}-item`).value = '';
      document.getElementById(`${prefix}-amount`).value = '';
      document.getElementById(`${prefix}-source`).value = '';

      saveState(true);
      renderAll();
      showToast(`Added ${type} expense (${fmtINR(amount)} via ${method}).`, 'success');
    }

    function setLogViewMode(mode) {
      state.logViewMode = mode;
      ['all', 'daily', 'monthly'].forEach(m => {
        const btn = document.getElementById(`log-view-${m}`);
        if (!btn) return;
        btn.className = btn.id === `log-view-${mode}`
          ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-stone-900 text-white'
          : 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 text-stone-700';
      });
      renderDailyLogPage();
    }

    function downloadMonthlyReportCSV() {
      const lines = [
        ['Type', 'Date', 'Item', 'Amount', 'Payment Method', 'Source'].join(',')
      ];
      state.expenses.forEach(e => {
        lines.push([e.type, e.date, `"${String(e.item || '').replace(/"/g, '""')}"`, e.amount, e.method, `"${String(e.source || '').replace(/"/g, '""')}"`].join(','));
      });
      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sam-kitchen-expenses.csv';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Downloaded monthly expense report CSV.', 'success');
    }

    function renderDailyLogPage() {
      const w = computeWalletStats();
      const ccAvailEl = document.getElementById('wallet-cc-avail');
      const ccUsedEl = document.getElementById('wallet-cc-used');
      const ccLimInp = document.getElementById('wallet-cc-limit-input');
      const cashBalEl = document.getElementById('wallet-cash-balance');
      const cashInp = document.getElementById('wallet-cash-input');
      const zomBalEl = document.getElementById('wallet-zomato-credits');
      const zomInp = document.getElementById('wallet-zomato-input');

      if (ccAvailEl) ccAvailEl.textContent = `Avail: ${fmtINR(w.ccAvailable)}`;
      if (ccUsedEl) ccUsedEl.textContent = `${fmtINR(w.ccUsed)} Used`;
      if (ccLimInp && document.activeElement !== ccLimInp) ccLimInp.value = w.ccLimit;
      if (cashBalEl) cashBalEl.textContent = fmtINR(w.cashRemaining);
      if (cashInp && document.activeElement !== cashInp) cashInp.value = w.cashReserve;
      if (zomBalEl) zomBalEl.textContent = fmtINR(w.zomRemaining);
      if (zomInp && document.activeElement !== zomInp) zomInp.value = w.zomPool;

      const monthFilter = document.getElementById('log-month-filter')?.value || '';
      const filtered = state.expenses.filter(e => !monthFilter || String(e.date || '').startsWith(monthFilter));
      const container = document.getElementById('dailylog-content');
      if (!container) return;

      if (state.logViewMode === 'monthly') {
        const kit = filtered.filter(e => e.type === 'kitchen').reduce((s, e) => s + Number(e.amount || 0), 0);
        const house = filtered.filter(e => e.type === 'house').reduce((s, e) => s + Number(e.amount || 0), 0);
        container.innerHTML = `
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="p-3.5 rounded-xl bg-orange-50 border border-orange-200"><p class="text-[11px] font-bold text-orange-800">Kitchen Total</p><p class="text-lg font-extrabold text-stone-900">${fmtINR(kit)}</p></div>
            <div class="p-3.5 rounded-xl bg-stone-100 border border-stone-200"><p class="text-[11px] font-bold text-stone-700">House Total</p><p class="text-lg font-extrabold text-stone-900">${fmtINR(house)}</p></div>
            <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200"><p class="text-[11px] font-bold text-emerald-800">Combined Spend</p><p class="text-lg font-extrabold text-stone-900">${fmtINR(kit + house)}</p></div>
          </div>
        `;
        return;
      }

      container.innerHTML = filtered.length ? filtered.map(e => `
        <div class="p-3 rounded-xl border border-stone-200 bg-stone-50/80 flex items-center justify-between gap-2">
          <div>
            <span class="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase mr-2 ${e.type === 'kitchen' ? 'bg-orange-100 text-orange-800' : 'bg-stone-200 text-stone-800'}">${escapeHtml(e.type)}</span>
            <strong class="text-stone-900">${escapeHtml(e.item)}</strong>
            <span class="text-[11px] text-stone-500 ml-2">${escapeHtml(e.date)} • ${escapeHtml(e.method)} • ${escapeHtml(e.source || '')}</span>
          </div>
          <span class="font-extrabold text-stone-900">${fmtINR(e.amount)}</span>
        </div>
      `).join('') : '<p class="text-stone-400">No expense entries match this filter.</p>';
    }

    // =========================================================================
    // 8G. PAYMENTS & CREDIT ANALYTICS + ZOMATO ADS & COMMISSION
    // =========================================================================
    function recordCCRepayment(e) {
      e.preventDefault();
      const amount = Number(document.getElementById('cc-repay-amount')?.value || 0);
      const date = document.getElementById('cc-repay-date')?.value || new Date().toISOString().slice(0, 10);
      const note = document.getElementById('cc-repay-note')?.value.trim() || 'Card payment';
      if (amount <= 0) return;

      state.ccRepayments.unshift({ id: 'r_' + Date.now(), amount, date, note });
      document.getElementById('cc-repay-amount').value = '';
      document.getElementById('cc-repay-note').value = '';

      saveState(true);
      renderAll();
      showToast(`Recorded CC repayment of ${fmtINR(amount)}.`, 'success');
    }

    function renderPaymentsPage() {
      const w = computeWalletStats();
      const ccUsedEl = document.getElementById('pay-cc-used');
      const ccRemEl = document.getElementById('pay-cc-rem');
      const cashSpEl = document.getElementById('pay-cash-spent');
      const cashRemEl = document.getElementById('pay-cash-rem');
      const zomSpEl = document.getElementById('pay-zomato-spent');
      const zomRemEl = document.getElementById('pay-zomato-rem');

      if (ccUsedEl) ccUsedEl.textContent = fmtINR(w.ccUsed);
      if (ccRemEl) ccRemEl.textContent = `Available Limit: ${fmtINR(w.ccAvailable)}`;
      if (cashSpEl) cashSpEl.textContent = fmtINR(w.cashSpent);
      if (cashRemEl) cashRemEl.textContent = `Reserve Left: ${fmtINR(w.cashRemaining)}`;
      if (zomSpEl) zomSpEl.textContent = fmtINR(w.zomSpent);
      if (zomRemEl) zomRemEl.textContent = `Credits Left: ${fmtINR(w.zomRemaining)}`;

      const repHist = document.getElementById('cc-repay-history');
      if (repHist) {
        repHist.innerHTML = (state.ccRepayments || []).map(r => `
          <div class="p-2 rounded-lg bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
            <span><strong>${fmtINR(r.amount)}</strong> — ${escapeHtml(r.note)}</span>
            <span class="text-stone-500">${escapeHtml(r.date)}</span>
          </div>
        `).join('');
      }

      const ccTopEl = document.getElementById('pay-cc-top-list');
      if (ccTopEl) {
        const ccItems = state.expenses
          .filter(e => e.method === 'Credit Card')
          .slice()
          .sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0));
        ccTopEl.innerHTML = ccItems.length ? ccItems.map(item => `
          <div class="p-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between">
            <div>
              <p class="font-bold text-stone-900">${escapeHtml(item.item)}</p>
              <p class="text-[11px] text-stone-500">${escapeHtml(item.type)} • ${escapeHtml(item.date)}</p>
            </div>
            <span class="font-extrabold text-stone-900">${fmtINR(item.amount)}</span>
          </div>
        `).join('') : '<p class="text-stone-400">No Credit Card expenses recorded yet.</p>';
      }

      renderPaymentCharts(w);
    }

    function renderPaymentCharts(w) {
      const ctx = document.getElementById('payMethodChart');
      if (!ctx || typeof Chart === 'undefined') return;
      if (charts.payMethod) charts.payMethod.destroy();
      charts.payMethod = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: ['Credit Card Used', 'Cash Spent', 'Zomato Credits Spent'],
          datasets: [{
            data: [w.ccUsed, w.cashSpent, w.zomSpent],
            backgroundColor: ['#1c1917', '#059669', '#ea580c']
          }]
        },
        options: { responsive: true, maintainAspectRatio: false }
      });
    }

    function updateAdsConfig(key, val) {
      state.adsConfig[key] = Math.max(0, Number(val || 0));
      saveState(true);
      renderAdsPage();
      renderDashboard();
      showToast('Updated Zomato commission / fee setting.', 'success');
    }

    function addZomatoAdCampaign(e) {
      e.preventDefault();
      const name = document.getElementById('ad-camp-name')?.value.trim();
      const date = document.getElementById('ad-camp-date')?.value || new Date().toISOString().slice(0, 10);
      const spend = Number(document.getElementById('ad-camp-spend')?.value || 0);
      const orders = Number(document.getElementById('ad-camp-orders')?.value || 0);
      if (!name || spend <= 0) return;

      state.zomatoAds.unshift({ id: 'a_' + Date.now(), name, date, spend, orders });
      document.getElementById('ad-camp-name').value = '';
      document.getElementById('ad-camp-spend').value = '';

      saveState(true);
      renderAdsPage();
      renderDashboard();
      showToast(`Logged Zomato ad spend "${name}" (${fmtINR(spend)}).`, 'success');
    }

    function renderAdsPage() {
      const info = computeZomatoAdsAndCommission();
      const cfg = state.adsConfig || { commissionPct: 22, gstOnCommPct: 18, extraOrderFee: 0 };

      const commTot = document.getElementById('ads-comm-total');
      const commLbl = document.getElementById('ads-comm-rate-label');
      const spTot = document.getElementById('ads-spend-total');
      const clkOrd = document.getElementById('ads-clicks-orders');
      const netAf = document.getElementById('ads-net-after');
      const roasV = document.getElementById('ads-roas-val');

      if (commTot) commTot.textContent = fmtINR(info.totalCommission);
      if (commLbl) commLbl.textContent = `Base ${cfg.commissionPct}% + GST ${cfg.gstOnCommPct}% + Fees`;
      if (spTot) spTot.textContent = fmtINR(info.adSpend);
      if (clkOrd) clkOrd.textContent = `${state.zomatoAds.length} Campaigns (${info.attributedOrders} orders)`;
      if (netAf) netAf.textContent = fmtINR(info.netAfterCommAndAds);
      if (roasV) roasV.textContent = info.adSpend > 0 ? info.roas.toFixed(1) + 'x' : '0.0x';

      const cInp = document.getElementById('ads-comm-pct');
      const gInp = document.getElementById('ads-gst-pct');
      const fInp = document.getElementById('ads-extra-fee');
      if (cInp && document.activeElement !== cInp) cInp.value = cfg.commissionPct;
      if (gInp && document.activeElement !== gInp) gInp.value = cfg.gstOnCommPct;
      if (fInp && document.activeElement !== fInp) fInp.value = cfg.extraOrderFee;

      const brk = document.getElementById('ads-comm-breakdown');
      if (brk) {
        brk.innerHTML = `
          <div class="flex justify-between"><span>Gross Zomato Sales</span><strong>${fmtINR(info.gross)}</strong></div>
          <div class="flex justify-between"><span>Base Commission (${cfg.commissionPct}%)</span><span>-${fmtINR(info.baseCommission)}</span></div>
          <div class="flex justify-between"><span>GST on Commission (${cfg.gstOnCommPct}%)</span><span>-${fmtINR(info.gstOnComm)}</span></div>
          <div class="flex justify-between"><span>Extra Order Fees</span><span>-${fmtINR(info.extraFees)}</span></div>
          <div class="flex justify-between text-orange-700"><span>Logged Ad Spend</span><span>-${fmtINR(info.adSpend)}</span></div>
        `;
      }

      const campList = document.getElementById('ads-campaigns-list');
      if (campList) {
        campList.innerHTML = state.zomatoAds.map(a => `
          <div class="p-3 rounded-xl border border-stone-200 bg-stone-50/80 flex items-center justify-between">
            <div>
              <p class="font-bold text-stone-900">${escapeHtml(a.name)}</p>
              <p class="text-[11px] text-stone-500">${escapeHtml(a.date)} • ${Number(a.orders || 0)} attributed orders</p>
            </div>
            <span class="font-extrabold text-orange-700">${fmtINR(a.spend)}</span>
          </div>
        `).join('');
      }

      const ctx = document.getElementById('adsBreakdownChart');
      if (ctx && typeof Chart !== 'undefined') {
        if (charts.adsBreak) charts.adsBreak.destroy();
        charts.adsBreak = new Chart(ctx, {
          type: 'doughnut',
          data: {
            labels: ['Net After Comm & Ads', 'Commission + GST + Fees', 'Zomato Ads'],
            datasets: [{
              data: [Math.max(0, info.netAfterCommAndAds), info.totalCommission, info.adSpend],
              backgroundColor: ['#059669', '#1c1917', '#ea580c']
            }]
          },
          options: { responsive: true, maintainAspectRatio: false }
        });
      }
    }

    // =========================================================================
    // 12. MASTER RENDER & INIT
    // =========================================================================
    function renderAll() {
      renderDashboard();
      if (typeof renderZomatoPage === 'function') renderZomatoPage();
      if (typeof renderFrozenPage === 'function') renderFrozenPage();
      if (typeof renderInventoryPage === 'function') renderInventoryPage();
      if (typeof renderDailyLogPage === 'function') renderDailyLogPage();
      if (typeof renderPaymentsPage === 'function') renderPaymentsPage();
      if (typeof renderAdsPage === 'function') renderAdsPage();
      if (typeof renderMaterialsPage === 'function') renderMaterialsPage();
      if (state.lastEODSync) {
        const lbl = document.getElementById('eod-last-sync-label');
        if (lbl) lbl.textContent = 'Last synced: ' + new Date(state.lastEODSync).toLocaleString();
      }
    }

    window.addEventListener('DOMContentLoaded', async () => {
      const today = new Date().toISOString().slice(0, 10);
      ['zom-order-date', 'kit-date', 'house-date', 'cc-repay-date', 'ad-camp-date'].forEach(id => {
        const el = document.getElementById(id);
        if (el && !el.value) el.value = today;
      });
      const secInp = document.getElementById('sec-password-input');
      if (secInp) {
        secInp.addEventListener('keydown', evt => {
          if (evt.key === 'Enter') {
            evt.preventDefault();
            confirmSecurityAction();
          }
        });
      }
      await sheetsInitialLoad();
      renderAll();
      setInterval(sheetsPoll, 10000);
      if (state.activePage && state.activePage !== 'dashboard') {
        switchPage(state.activePage);
      }
    });
