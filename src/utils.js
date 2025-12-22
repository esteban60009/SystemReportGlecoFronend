// Funciones utilitarias
export const formatDateTime = (isoString) => {
  if (!isoString) return "No disponible";
  const date = new Date(isoString);
  return date.toLocaleString("es-MX", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatSize = (bytes) => {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const size = bytes / Math.pow(1024, i);
  return `${size.toFixed(1)} ${units[i]}`;
};

export const getAddressFromCoords = async (lat, lng) => {
  try {
    // En producción, usar una API real como Google Maps Geocoding
    // const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=TU_API_KEY`);
    // const data = await response.json();
    // return data.results[0]?.formatted_address || "Dirección no disponible";
    
    // Simulación de dirección
    const addresses = [
      "Av. Insurgentes Sur 123, Col. Del Valle, CDMX",
      "Calz. de Tlalpan 456, Col. Portales, CDMX",
      "Av. Revolución 789, Col. San Ángel, CDMX",
      "Blvd. Adolfo López Mateos 101, Col. San Jerónimo, CDMX",
      "Av. Universidad 202, Col. Copilco, CDMX"
    ];
    return addresses[Math.floor(Math.random() * addresses.length)];
  } catch (error) {
    console.error("Error obteniendo dirección:", error);
    return "Error obteniendo dirección";
  }
};