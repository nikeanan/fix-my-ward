'use client';

import dynamic from 'next/dynamic';

const DynamicMap = dynamic(() => import('./Map'), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-gray-900 animate-pulse rounded-xl flex items-center justify-center text-gray-500">
      Loading interactive map...
    </div>
  ),
});

export default DynamicMap;
