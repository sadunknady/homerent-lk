import { Metadata } from 'next';
import { supabase } from '@/lib/supabase';
import PropertyDetailClient from './PropertyDetailClient';

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;

  try {
    const { data: property } = await supabase
      .from('properties')
      .select('title, description, city, address, price, beds, baths, prop_type, images')
      .eq('id', id)
      .maybeSingle();

    if (!property) {
      return {
        title: 'Property Not Found',
        description: 'The requested property listing could not be found on HomeRent.lk.',
      };
    }

    const formattedPrice = Number(property.price || 0).toLocaleString();
    const seoTitle = `${property.title} - Rs. ${formattedPrice}/mo in ${property.city}`;
    const seoDescription =
      property.description?.substring(0, 155) ||
      `${property.beds} Bed, ${property.baths} Bath ${property.prop_type} for rent in ${property.address}, ${property.city} at Rs. ${formattedPrice} per month.`;

    const previewImage =
      property.images && Array.isArray(property.images) && property.images.length > 0
        ? property.images[0]
        : 'https://homerent.lk/logo.png';

    return {
      title: seoTitle,
      description: seoDescription,
      keywords: [
        `${property.prop_type} for rent in ${property.city}`,
        `house for rent in ${property.city}`,
        `${property.city} rental`,
        property.title,
        'HomeRent.lk',
      ],
      alternates: {
        canonical: `https://homerent.lk/property/${id}`,
      },
      openGraph: {
        title: seoTitle,
        description: seoDescription,
        url: `https://homerent.lk/property/${id}`,
        siteName: 'HomeRent.lk',
        images: [
          {
            url: previewImage,
            width: 1200,
            height: 630,
            alt: property.title,
          },
        ],
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title: seoTitle,
        description: seoDescription,
        images: [previewImage],
      },
    };
  } catch (error) {
    return {
      title: 'Property Details | HomeRent.lk',
      description: 'View rental property details on HomeRent.lk',
    };
  }
}

export default function PropertyDetailPage() {
  return <PropertyDetailClient />;
}