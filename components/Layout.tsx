import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen w-full flex justify-center bg-gray-100 font-sans">
      <div className="w-full max-w-md bg-white h-screen shadow-2xl flex flex-col relative overflow-hidden">
        {children}
      </div>
    </div>
  );
};