'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface ParsedVoiceAdData {
  title?: string;
  description?: string;
  price?: string;
  propType?: string;
  bedrooms?: string;
  bathrooms?: string;
  district?: string;
  city?: string;
}

interface VoiceAdInputProps {
  onApplyParsedData: (data: ParsedVoiceAdData) => void;
}

const CITY_DISTRICT_MAP: Array<{ keywords: string[]; city: string; district: string }> = [
  { keywords: ['peradeniya', 'පේරාදෙණිය', 'පේරාදෙනිය'], city: 'Peradeniya', district: 'Kandy' },
  { keywords: ['katugastota', 'කටුගස්තොට'], city: 'Katugastota', district: 'Kandy' },
  { keywords: ['kundasale', 'කුණ්ඩසාලේ'], city: 'Kundasale', district: 'Kandy' },
  { keywords: ['gampola', 'ගම්පොල'], city: 'Gampola', district: 'Kandy' },
  { keywords: ['kandy', 'මහනුවර', 'නුවර'], city: 'Kandy', district: 'Kandy' },
  { keywords: ['nugegoda', 'නුගේගොඩ'], city: 'Nugegoda', district: 'Colombo' },
  { keywords: ['maharagama', 'මහරගම'], city: 'Maharagama', district: 'Colombo' },
  { keywords: ['malabe', 'මාලබේ'], city: 'Malabe', district: 'Colombo' },
  { keywords: ['dehiwala', 'දෙහිවල'], city: 'Dehiwala', district: 'Colombo' },
  { keywords: ['battaramulla', 'බත්තරමුල්ල'], city: 'Battaramulla', district: 'Colombo' },
  { keywords: ['colombo', 'කොළඹ'], city: 'Colombo', district: 'Colombo' },
  { keywords: ['negombo', 'මීගමුව'], city: 'Negombo', district: 'Gampaha' },
  { keywords: ['kadawatha', 'කඩවත'], city: 'Kadawatha', district: 'Gampaha' },
  { keywords: ['kiribathgoda', 'කිරිබත්ගොඩ'], city: 'Kiribathgoda', district: 'Gampaha' },
  { keywords: ['gampaha', 'ගම්පහ'], city: 'Gampaha', district: 'Gampaha' },
  { keywords: ['kurunegala', 'කුරුණෑගල'], city: 'Kurunegala', district: 'Kurunegala' },
  { keywords: ['galle', 'ගාල්ල'], city: 'Galle', district: 'Galle' },
  { keywords: ['matara', 'මාතර'], city: 'Matara', district: 'Matara' },
  { keywords: ['kegalle', 'කෑගල්ල'], city: 'Kegalle', district: 'Kegalle' },
  { keywords: ['matale', 'මාතලේ'], city: 'Matale', district: 'Matale' },
  { keywords: ['nuwara eliya', 'නුවරඑළිය'], city: 'Nuwara Eliya', district: 'Nuwara Eliya' },
  { keywords: ['anuradhapura', 'අනුරාධපුර'], city: 'Anuradhapura', district: 'Anuradhapura' },
  { keywords: ['jaffna', 'යාපනය'], city: 'Jaffna', district: 'Jaffna' },
];

function extractSinhalaPrice(text: string): number | null {
  // 1. Direct digits or "45k"
  const kMatch = text.toLowerCase().match(/(\d+(?:\.\d+)?)\s*k\b/);
  if (kMatch) {
    return Math.round(parseFloat(kMatch[1]) * 1000);
  }

  const numMatches = text.replace(/,/g, '').match(/\b\d{4,7}\b/g);
  if (numMatches && numMatches.length > 0) {
    const validPrices = numMatches.map(Number).filter((n) => n >= 2000 && n <= 2000000);
    if (validPrices.length > 0) {
      return Math.max(...validPrices);
    }
  }

  // 2. Sinhala spoken number words (e.g. "හතළිස් පන්දහසයි", "තිස් පන්දාහ", "විසිපන්දාහ")
  let total = 0;

  if (/ලක්ෂ\s*දෙක|දෙලක්ෂ/.test(text)) total += 200000;
  else if (/ලක්ෂ|ලක්ෂය/.test(text)) total += 100000;

  if (/අනූ|අනූව/.test(text)) total += 90000;
  else if (/අසූ|අසූව/.test(text)) total += 80000;
  else if (/හැත්තෑ|හැත්තෑව/.test(text)) total += 70000;
  else if (/හැට|හැටව/.test(text)) total += 60000;
  else if (/පනස්|පනහ/.test(text)) total += 50000;
  else if (/හතළිස්|හතළිහ|හලිස්/.test(text)) total += 40000;
  else if (/තිස්|තිහ/.test(text)) total += 30000;
  else if (/විසි|විස්ස/.test(text)) total += 20000;
  else if (/දහස්|දහස|දස\s*දහස|දහදාහ/.test(text) && !/පන්දහස|පන්දාහ/.test(text)) {
    total += 10000;
  }

  if (/පන්දහස|පන්දාහ|පහක්|පහ/.test(text) && total > 0) total += 5000;
  else if (/හතරක්|හතර/.test(text) && total > 0 && total < 100000) total += 4000;
  else if (/තුනක්|තුන/.test(text) && total > 0 && total < 100000) total += 3000;
  else if (/දෙකක්|දෙක/.test(text) && total > 0 && total < 100000) total += 2000;
  else if (/එකක්|එක/.test(text) && total > 0 && total < 100000) total += 1000;

  return total >= 2000 ? total : null;
}

function extractBedroomCount(text: string): string | null {
  const lower = text.toLowerCase();

  // Digits first
  const bedDigitMatch =
    lower.match(/(\d+)\s*(?:bed|bedroom|bedrooms|කාමර|නිදන කාමර)/) ||
    lower.match(/(?:කාමර|නිදන කාමර)\s*(\d+)/);
  if (bedDigitMatch) {
    return bedDigitMatch[1];
  }

  // Sinhala word counts near "කාමර"
  if (/කාමර[\s\S]{0,18}?(පහක්|පහ)/.test(text) || /(පහක්|පහ)\s*කාමර/.test(text)) return '5+';
  if (/කාමර[\s\S]{0,18}?(හතරක්|හතර)/.test(text) || /(හතරක්|හතර)\s*කාමර/.test(text)) return '4';
  if (/කාමර[\s\S]{0,18}?(තුනක්|තුන)/.test(text) || /(තුනක්|තුන)\s*කාමර/.test(text)) return '3';
  if (/කාමර[\s\S]{0,18}?(දෙකක්|දෙක)/.test(text) || /(දෙකක්|දෙක)\s*කාමර/.test(text)) return '2';
  if (/කාමර[\s\S]{0,18}?(එකක්|එක|තනි)/.test(text) || /(එකක්|එක|තනි)\s*කාමර/.test(text)) return '1';

  return null;
}

function parseSpokenTextToAd(transcript: string): ParsedVoiceAdData {
  const clean = transcript.trim();
  const lower = clean.toLowerCase();
  const result: ParsedVoiceAdData = {
    description: clean,
  };

  // 1. Price (digits + Sinhala number words)
  const parsedPrice = extractSinhalaPrice(clean);
  if (parsedPrice) {
    result.price = String(parsedPrice);
  }

  // 2. Property Type
  if (/annex|ඇනෙක්ස්|ඇනෙක්සිය/.test(lower)) {
    result.propType = 'Annex';
  } else if (/boarding|බෝඩිම|බෝඩින්/.test(lower)) {
    result.propType = 'Boarding';
  } else if (/apartment|flat|අපාර්ට්මන්ට්/.test(lower)) {
    result.propType = 'Apartment';
  } else if (/commercial|shop|office|කඩ කාමර|කාර්යාල/.test(lower)) {
    result.propType = 'Commercial';
  } else if (/room|කාමරයක්|තනි කාමර/.test(lower) && !/කාමර\s*\d/.test(lower)) {
    result.propType = 'Room';
  } else if (/house|home|ගෙයක්|නිවසක්|නිවස/.test(lower)) {
    result.propType = 'House';
  }

  // 3. Bedrooms (digits + Sinhala word counts)
  const parsedBeds = extractBedroomCount(clean);
  if (parsedBeds) {
    result.bedrooms = parsedBeds;
  }

  // 4. Bathrooms
  const bathMatch =
    lower.match(/(\d+)\s*(?:bath|bathroom|bathrooms|නාන කාමර|බාත්රූම්)/) ||
    lower.match(/(?:නාන කාමර|බාත්රූම්)\s*(\d+)/);
  if (bathMatch) {
    result.bathrooms = bathMatch[1];
  }

  // 5. City & District
  for (const entry of CITY_DISTRICT_MAP) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      result.city = entry.city;
      result.district = entry.district;
      break;
    }
  }

  // 6. Clean Title Suggestion
  const typeLabel = result.propType || 'Property';
  const bedPrefix = result.bedrooms ? `${result.bedrooms} Bedroom ` : '';
  const locSuffix = result.city ? ` in ${result.city}` : result.district ? ` in ${result.district}` : '';
  result.title = `${bedPrefix}${typeLabel} for Rent${locSuffix}`;

  return result;
}

export default function VoiceAdInput({ onApplyParsedData }: VoiceAdInputProps) {
  const recognitionRef = useRef<any>(null);
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState<'si-LK' | 'en-US'>('si-LK');
  const [transcript, setTranscript] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SpeechRecognitionAPI =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      setSupported(false);
      return;
    }

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: any) => {
      let fullText = '';
      for (let i = 0; i < event.results.length; i++) {
        fullText += event.results[i][0].transcript;
      }
      setTranscript(fullText);
    };

    recognition.onerror = (event: any) => {
      setListening(false);
      if (event.error === 'not-allowed') {
        setErrorMsg('මයික්‍රෆෝනය (Microphone) සඳහා බ්‍රව්සරයේ අවසර ලබා දෙන්න.');
      } else if (event.error !== 'aborted') {
        setErrorMsg('හඬ හඳුනාගැනීමේදී දෝෂයක් ඇති විය. නැවත උත්සාහ කරන්න.');
      }
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      try {
        recognition.stop();
      } catch {
        // Ignore
      }
    };
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    setErrorMsg('');

    if (listening) {
      recognitionRef.current.stop();
      setListening(false);
    } else {
      recognitionRef.current.lang = lang;
      try {
        recognitionRef.current.start();
        setListening(true);
      } catch {
        setListening(false);
      }
    }
  };

  const handleAutoFill = () => {
    if (!transcript.trim()) return;
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
    }
    const parsed = parseSpokenTextToAd(transcript);
    onApplyParsedData(parsed);
  };

  if (!supported) {
    return null;
  }

  return (
    <div
      style={{
        background: 'linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)',
        border: '1.5px solid #a7f3d0',
        borderRadius: '16px',
        padding: '16px',
        marginBottom: '20px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: '#065f46' }}>
            🎙️ කටහඬින් දැන්වීම පුරවන්න (Voice-to-Ad — Free)
          </div>
          <div style={{ fontSize: '12px', color: '#047857', marginTop: '2px' }}>
            උදා: &ldquo;මහනුවර පේරාදෙණියේ කාමර 3ක ගෙයක් කුලියට දීමට ඇත, කුලිය 45000යි&rdquo;
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as 'si-LK' | 'en-US')}
            disabled={listening}
            style={{
              padding: '7px 10px',
              borderRadius: '10px',
              border: '1px solid #6ee7b7',
              background: '#ffffff',
              color: '#065f46',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <option value="si-LK">🇱🇰 සිංහල</option>
            <option value="en-US">🇬🇧 English</option>
          </select>

          <button
            type="button"
            onClick={toggleListening}
            style={{
              background: listening ? '#dc2626' : '#059669',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              padding: '8px 14px',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 10px rgba(5, 150, 105, 0.25)',
            }}
          >
            <span>{listening ? '⏹️ නවත්වන්න' : '🎤 කතා කරන්න'}</span>
          </button>
        </div>
      </div>

      {listening && (
        <div
          style={{
            marginTop: '10px',
            fontSize: '12px',
            fontWeight: 700,
            color: '#dc2626',
          }}
        >
          🔴 සවන් දෙමින් පවතී... දැන් පැහැදිලිව කතා කරන්න.
        </div>
      )}

      {errorMsg && (
        <div
          style={{
            marginTop: '10px',
            fontSize: '12px',
            color: '#b91c1c',
            background: '#fef2f2',
            padding: '8px 10px',
            borderRadius: '8px',
          }}
        >
          ⚠️ {errorMsg}
        </div>
      )}

      {(transcript || listening) && (
        <div style={{ marginTop: '12px' }}>
          <textarea
            rows={2}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="ඔබ කියන දේ මෙතන සටහන් වේ..."
            style={{
              width: '100%',
              borderRadius: '10px',
              border: '1px solid #a7f3d0',
              padding: '9px 12px',
              fontSize: '13px',
              color: '#0f172a',
              background: '#ffffff',
              outline: 'none',
              resize: 'vertical',
            }}
          />

          <div style={{ display: 'flex', gap: '8px', marginTop: '8px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={() => setTranscript('')}
              style={{
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                color: '#475569',
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Clear
            </button>
            <button
              type="button"
              onClick={handleAutoFill}
              disabled={!transcript.trim()}
              style={{
                background: '#0f172a',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                padding: '6px 14px',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ✨ Form එකට Auto-Fill කරන්න
            </button>
          </div>
        </div>
      )}
    </div>
  );
}