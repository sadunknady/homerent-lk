import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const record = payload.record;
    
    if (!record) {
      return NextResponse.json({ error: 'No record found in payload' }, { status: 400 });
    }

    const pageId = process.env.FACEBOOK_PAGE_ID;
    const accessToken = process.env.FACEBOOK_ACCESS_TOKEN;

    if (!pageId || !accessToken) {
      return NextResponse.json({ error: 'Facebook credentials not configured' }, { status: 500 });
    }

    // Facebook Post එකට යන විස්තරය සැකසීම
    const message = `🏠 NEW PROPERTY FOR RENT IN SRI LANKA!\n\n` +
      `📌 Title: ${record.title}\n` +
      `🏡 Type: ${record.prop_type} (${record.furnishing})\n` +
      `📍 Location: ${record.address}, ${record.city}\n` +
      `💰 Monthly Rent: Rs. ${Number(record.price).toLocaleString()} / month\n` +
      `🛏️ Beds: ${record.beds} | 🚿 Baths: ${record.baths}\n\n` +
      `📝 Description:\n${record.description}\n\n` +
      `📞 Contact Owner: ${record.contact_name} (${record.contact_phone})\n\n` +
      `✨ List your property free on homerent.lk!`;

    const imageUrl = record.images && record.images.length > 0 ? record.images[0] : null;

    let fbResponse;

    if (imageUrl) {
      // 1. පින්තූරයක් සමඟ Facebook Page එකට Post කිරීම (Graph API v19.0 / v20.0 Photos Endpoint)
      const fbUrl = `https://graph.facebook.com/v19.0/${pageId}/photos`;
      fbResponse = await fetch(fbUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: imageUrl,
          caption: message,
          access_token: accessToken,
        }),
      });
    } else {
      // 2. පින්තූරයක් නැත්නම් සාමාන්‍ය Feed Post එකක් කිරීම
      const fbUrl = `https://graph.facebook.com/v19.0/${pageId}/feed`;
      fbResponse = await fetch(fbUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: message,
          access_token: accessToken,
        }),
      });
    }

    const fbData = await fbResponse.json();

    if (!fbResponse.ok) {
      throw new Error(fbData.error?.message || 'Failed to post to Facebook');
    }

    return NextResponse.json({ success: true, fbData });
  } catch (err: any) {
    console.error('Facebook Auto-Post Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}