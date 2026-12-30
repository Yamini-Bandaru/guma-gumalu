import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { Download, FileText, Printer, QrCode } from 'lucide-react';
import type { RestaurantSettings } from '../../types/restaurant.ts';

interface QrMenuPanelProps {
  settings: RestaurantSettings;
}

export function QrMenuPanel({ settings }: QrMenuPanelProps) {
  const [menuUrl, setMenuUrl] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const permanentUrl = `${window.location.origin}/#menu`;
    setMenuUrl(permanentUrl);
  }, []);

  useEffect(() => {
    if (!menuUrl) return;
    QRCode.toDataURL(menuUrl, {
      width: 600,
      margin: 2,
      color: {
        dark: '#30251E',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        setQrDataUrl(url);
        setError(null);
      })
      .catch(() => {
        setError('Unable to generate QR code.');
      });
  }, [menuUrl]);

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'guma-gumalu-digital-menu-qr.png';
    link.click();
  };

  const handleDownloadPdf = () => {
    if (!qrDataUrl) return;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    // Background cream card
    doc.setFillColor(255, 248, 237);
    doc.rect(0, 0, 210, 297, 'F');

    // Top dark espresso header band
    doc.setFillColor(30, 22, 18);
    doc.rect(0, 0, 210, 56, 'F');

    doc.setTextColor(255, 194, 71);
    doc.setFontSize(11);
    doc.text('AUTHENTIC ANDHRA & MULTI-CUISINE DINING', 105, 18, { align: 'center' });

    doc.setTextColor(255, 248, 237);
    doc.setFontSize(22);
    doc.text(settings.restaurantName, 105, 34, { align: 'center' });

    doc.setTextColor(245, 124, 0);
    doc.setFontSize(12);
    doc.text(settings.tagline, 105, 45, { align: 'center' });

    // White QR container
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(217, 101, 0);
    doc.setLineWidth(0.8);
    doc.roundedRect(45, 72, 120, 128, 6, 6, 'FD');

    doc.addImage(qrDataUrl, 'PNG', 55, 80, 100, 100);

    doc.setTextColor(48, 37, 30);
    doc.setFontSize(18);
    doc.text('Scan to Explore Our Menu', 105, 192, { align: 'center' });

    // Footer info
    doc.setFontSize(10);
    doc.setTextColor(90, 75, 65);
    const wrappedAddress = doc.splitTextToSize(settings.address, 150);
    doc.text(wrappedAddress, 105, 222, { align: 'center' });

    doc.setFontSize(11);
    doc.setTextColor(217, 101, 0);
    doc.text(`Order & Enquiries: ${settings.phone}`, 105, 246, { align: 'center' });

    doc.setFontSize(9);
    doc.setTextColor(120, 105, 95);
    doc.text(menuUrl, 105, 260, { align: 'center' });

    doc.save('guma-gumalu-menu-poster.pdf');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#D96500] mb-1">
            <QrCode className="w-4 h-4" />
            <span>Table &amp; Counter QR Menu</span>
          </div>
          <h3 className="font-display text-xl font-bold text-[#30251E]">
            Printable QR Code Digital Menu
          </h3>
          <p className="text-xs text-[#30251E]/70 mt-1">
            Permanent menu URL:{' '}
            <span className="font-mono text-[#30251E]">{menuUrl}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={!qrDataUrl}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#30251E]/15 hover:bg-[#FFF8ED] text-xs font-semibold text-[#30251E] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#F57C00]" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={!qrDataUrl}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F57C00] hover:bg-[#D96500] text-white text-xs font-semibold cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Download Poster PDF</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#30251E] text-[#FFF8ED] text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-[#C62828]">{error}</p>}

      {/* Print-Friendly Poster Preview */}
      <div className="max-w-sm mx-auto rounded-2xl overflow-hidden border border-[#30251E]/15 bg-[#FFF8ED] shadow-sm text-center">
        <div className="bg-[#1E1612] text-[#FFF8ED] px-6 py-5">
          <p className="text-[10px] tracking-wider uppercase text-[#FFC247] font-semibold">
            Authentic Andhra Dining · Nellore
          </p>
          <h4 className="font-display text-xl font-bold mt-1">{settings.restaurantName}</h4>
          <p className="text-xs text-[#FFF8ED]/75 mt-0.5">{settings.tagline}</p>
        </div>
        <div className="p-6 bg-[#FFF8ED]">
          {qrDataUrl && (
            <div className="inline-block p-3 bg-white rounded-2xl border border-[#F57C00]/30 shadow-xs">
              <img
                src={qrDataUrl}
                alt="QR code to Guma Gumalu digital menu"
                className="w-48 h-48 mx-auto"
              />
            </div>
          )}
          <p className="font-display text-lg font-bold text-[#30251E] mt-4">
            Scan to Explore Our Menu
          </p>
          <p className="text-[11px] text-[#30251E]/70 mt-1.5 leading-snug">{settings.address}</p>
          <p className="font-mono text-xs font-semibold text-[#D96500] mt-2">{settings.phone}</p>
        </div>
      </div>
    </div>
  );
}
