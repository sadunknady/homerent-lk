export async function postToFacebookPage(record: {
  title: string;
  prop_type: string;
  furnishing: string;
  address: string;
  city: string;
  price: number;
  beds: number;
  baths: number;
  description: string;
  contact_name: string;
  contact_phone: string;
  images?: string[];
}) {
  try {
    const response = await fetch('/api/post-to-facebook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ record }),
    });

    const data = await response.json();
    if (!response.ok) {
      console.error('Facebook Auto-Post Error:', data.error);
    } else {
      console.log('Successfully posted to Facebook:', data);
    }
  } catch (err) {
    console.error('Failed to trigger Facebook post:', err);
  }
}