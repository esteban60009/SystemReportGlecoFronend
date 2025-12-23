import React from 'react';
import { useResponsive } from '../Funciones/useResponsive';

export const ResponsiveLayout = ({ children }) => {
  const { isMobile } = useResponsive();
  
  return (
    <div className={`app-layout ${isMobile ? 'mobile-layout' : 'desktop-layout'}`}>
      {children}
    </div>
  );
};

export const ResponsiveTable = ({ children, columns }) => {
  const { isMobile } = useResponsive();
  
  if (isMobile) {
    return (
      <div className="responsive-table-mobile">
        {React.Children.map(children, (child, index) => (
          <div key={index} className="mobile-table-row">
            {child}
          </div>
        ))}
      </div>
    );
  }
  
  return (
    <div className="table-wrapper">
      <table className="reports-table">
        {children}
      </table>
    </div>
  );
};