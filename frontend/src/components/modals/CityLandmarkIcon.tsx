export function CityLandmarkIcon({
  city,
  active,
}: {
  city: string;
  active: boolean;
}) {
  const stroke = active ? '#FF385C' : '#3F3F3F';
  const fill = active ? '#FFF1F3' : 'none';
  switch (city) {
    case 'Mumbai':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 40h36M10 40V20l4-4h20l4 4v20" fill={fill} />
          <path d="M18 40V26a6 6 0 0 1 12 0v14" />
          <path d="M14 16v-4h4v4M30 16v-4h4v4M22 16v-5h4v5" />
          <path d="M13 24h2M33 24h2M13 30h2M33 30h2" />
        </svg>
      );
    case 'Delhi-NCR':
    case 'Delhi':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 40h32M14 40V14h20v26" fill={fill} />
          <path d="M19 40V26a5 5 0 0 1 10 0v14" />
          <path d="M12 14h24M16 10h16v4H16zM20 7h8v3h-8z" />
        </svg>
      );
    case 'Bengaluru':
    case 'Bangalore':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 40h36M8 40V24h32v16" fill={fill} />
          <path d="M18 24v-4a6 6 0 0 1 12 0v4M24 10v4M22 14h4" />
          <path d="M13 24v16M19 24v16M29 24v16M35 24v16" />
          <path d="M10 24l4-4h20l4 4" />
        </svg>
      );
    case 'Hyderabad':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 40h32M13 40V18h22v22" fill={fill} />
          <path d="M13 18V10l2-3 2 3v8M31 18V10l2-3 2 3v8" />
          <path d="M20 40V28a4 4 0 0 1 8 0v12" />
          <path d="M17 22h14" />
        </svg>
      );
    case 'Chandigarh':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14 40h20M24 40V22" />
          <path d="M16 18c0-5 5-8 10-8 4 0 7 3 8 6-3 0-5 2-6 4-3 2-8 2-12-2z" fill={fill} />
          <path d="M20 12c2-3 6-4 9-3" />
        </svg>
      );
    case 'Ahmedabad':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 40h34M12 40V14l2-4 2 4v26M32 40V14l2-4 2 4v26" fill={fill} />
          <path d="M16 24h16v16H16z" fill={fill} />
          <path d="M20 40v-9a4 4 0 0 1 8 0v9M20 24a4 4 0 0 1 8 0" />
        </svg>
      );
    case 'Pune':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 40h36M10 40V18h28v22" fill={fill} />
          <path d="M10 18h4v-4h4v4h4v-4h4v4h4v-4h4v4h4" />
          <path d="M19 40V27a5 5 0 0 1 10 0v13" />
        </svg>
      );
    case 'Chennai':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 40h32M12 40l3-24h18l3 24" fill={fill} />
          <path d="M16 16l2-6h12l2 6M14 24h20M13 31h22" />
          <path d="M21 40v-6a3 3 0 0 1 6 0v6" />
        </svg>
      );
    case 'Kolkata':
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 34h38" />
          <path d="M12 40V15M36 40V15" />
          <path d="M12 15l12 9 12-9" fill={fill} />
          <path d="M6 34l6-19M42 34l-6-19M18 20v14M24 24v10M30 20v14" />
          <path d="M8 40c4-1.5 8-1.5 12 0s8 1.5 12 0 6-1.5 8 0" />
        </svg>
      );
    case 'Kochi':
    default:
      return (
        <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 36V18l16-6M10 28l12-10" />
          <path d="M26 12l12 16H20l6-16z" fill={fill} />
          <path d="M10 36h10M8 40c4-1.5 8-1.5 12 0s8 1.5 12 0 6-1.5 8 0" />
        </svg>
      );
  }
}
