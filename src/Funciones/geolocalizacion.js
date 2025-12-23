export const obtenerGeolocalizacion = (setData, setError) => {
  if (!navigator.geolocation) {
    setError("Geolocalización no soportada");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const { latitude, longitude } = pos.coords;

      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
        );
        const data = await res.json();

        setData({
          lat: latitude,
          lng: longitude,
          direccion: data.display_name
        });
      } catch {
        setError("Error obteniendo dirección");
      }
    },
    () => setError("Permiso de ubicación denegado"),
    { enableHighAccuracy: true }
  );
};
