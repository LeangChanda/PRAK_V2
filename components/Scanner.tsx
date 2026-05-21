import React, { useEffect, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { X, CameraOff, ScanLine } from 'lucide-react';

interface ScannerProps {
  onScan: (text: string) => void;
  onClose: () => void;
}

export const Scanner: React.FC<ScannerProps> = ({ onScan, onClose }) => {
    const [permissionError, setPermissionError] = useState<string | null>(null);

    useEffect(() => {
        const html5QrCode = new Html5Qrcode("reader");
        let isMounted = true;
        
        const startScanner = async () => {
            try {
                // Config for scanning
                const config = { 
                    fps: 10, 
                    qrbox: { width: 250, height: 250 },
                    aspectRatio: window.innerWidth / window.innerHeight 
                };

                await html5QrCode.start(
                    { facingMode: "environment" },
                    config,
                    (decodedText) => {
                        if (isMounted) onScan(decodedText);
                    },
                    (errorMessage) => {
                        // ignore parsing errors
                    }
                );
            } catch (err: any) {
                console.error("Error starting scanner", err);
                if (isMounted) {
                    // Friendly error mapping
                    let msg = "Could not access camera.";
                    const errorMsg = err?.message || "";
                    const errorName = err?.name || "";

                    if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError' || errorMsg.includes("Permission denied")) {
                        msg = "Access to the camera was denied. Please allow camera permissions in your browser settings to continue.";
                    } else if (errorName === 'NotFoundError' || errorMsg.includes("No device found")) {
                        msg = "No camera found on this device.";
                    } else if (errorName === 'NotReadableError') {
                        msg = "Camera is currently in use by another application.";
                    }
                    setPermissionError(msg);
                }
            }
        };

        const timer = setTimeout(startScanner, 100);

        return () => {
            isMounted = false;
            clearTimeout(timer);
            if (html5QrCode.isScanning) {
                html5QrCode.stop().then(() => html5QrCode.clear()).catch(console.error);
            }
        };
    }, [onScan]);

    if (permissionError) {
        return (
            <div className="fixed inset-0 z-[60] bg-black/95 flex flex-col items-center justify-center p-6 animate-in fade-in">
                 <div className="bg-white w-full max-w-sm rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-2 bg-red-500"></div>
                    
                    <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CameraOff size={32} className="text-red-500" />
                    </div>
                    
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Camera Access Needed</h3>
                    <p className="text-gray-500 text-sm mb-8 leading-relaxed">
                        {permissionError}
                    </p>
                    
                    <button 
                        onClick={onClose}
                        className="w-full py-3.5 bg-gray-900 text-white font-bold rounded-xl hover:bg-gray-800 transition-all transform active:scale-95 flex items-center justify-center gap-2"
                    >
                        Close Scanner
                    </button>
                 </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-[60] bg-black flex flex-col">
            <div id="reader" className="w-full h-full absolute inset-0 [&>video]:object-cover [&>video]:w-full [&>video]:h-full bg-black" />
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none">
                 <div className="w-full flex-1 bg-black/60 flex items-end justify-center pb-8">
                    <div className="bg-white/10 backdrop-blur-md px-6 py-2.5 rounded-full border border-white/20 shadow-lg flex items-center gap-2">
                        <ScanLine size={16} className="text-red-400 animate-pulse" />
                        <p className="text-white font-medium text-sm tracking-wide">Align code within frame</p>
                    </div>
                 </div>
                 <div className="w-full flex h-[280px]">
                     <div className="flex-1 bg-black/60" />
                     <div className="relative w-[280px] h-[280px]">
                         <div className="absolute top-0 left-0 w-12 h-12 border-l-4 border-t-4 border-red-500 rounded-tl-3xl shadow-sm z-20" />
                         <div className="absolute top-0 right-0 w-12 h-12 border-r-4 border-t-4 border-red-500 rounded-tr-3xl shadow-sm z-20" />
                         <div className="absolute bottom-0 left-0 w-12 h-12 border-l-4 border-b-4 border-red-500 rounded-bl-3xl shadow-sm z-20" />
                         <div className="absolute bottom-0 right-0 w-12 h-12 border-r-4 border-b-4 border-red-500 rounded-br-3xl shadow-sm z-20" />
                         <div className="absolute w-[90%] h-0.5 bg-red-500 top-0 left-[5%] animate-scan shadow-[0_0_20px_rgba(239,68,68,0.8)] z-10" />
                         <div className="absolute inset-0 border border-white/20 rounded-3xl" />
                     </div>
                     <div className="flex-1 bg-black/60" />
                 </div>
                 <div className="w-full flex-1 bg-black/60 flex items-center justify-center pt-8 pointer-events-auto">
                     <button 
                        onClick={onClose}
                        className="bg-white text-gray-900 w-16 h-16 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors shadow-[0_0_30px_rgba(255,255,255,0.15)] active:scale-90 transform duration-200"
                     >
                         <X size={28} />
                     </button>
                 </div>
            </div>
            <style>{`
                @keyframes scan {
                    0% { top: 10%; opacity: 0; }
                    10% { opacity: 1; }
                    90% { opacity: 1; }
                    100% { top: 90%; opacity: 0; }
                }
                .animate-scan {
                    animation: scan 2s cubic-bezier(0.4, 0, 0.2, 1) infinite;
                }
            `}</style>
        </div>
    );
};