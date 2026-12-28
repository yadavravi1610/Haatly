import { useCallback, useRef, useState } from 'react';
import axios from 'axios';
import { LocateFixed, MapPin } from 'lucide-react';
import { useDismiss } from '../../hooks/useDismiss';

const savedPlace = () => {
  const city = localStorage.getItem('locationName');
  const pincode = localStorage.getItem('userZipCode');
  return city && pincode ? { city, pincode } : null;
};

const findByPincode = async (pincode) => {
  const { data } = await axios.get(`https://api.postalpincode.in/pincode/${pincode}`);
  const office = data[0].PostOffice?.[0];
  return office && { city: office.District, pincode: office.Pincode };
};

const findByPosition = async () => {
  const { coords } = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject));
  const { data } = await axios.get(
    `https://secure.geonames.org/findNearbyPostalCodesJSON?lat=${coords.latitude}&lng=${coords.longitude}&username=yadavravi1610`
  );
  const place = data.postalCodes?.[0];
  return place && { city: place.placeName, pincode: place.postalCode };
};

const DeliveryLocation = () => {
  const box = useRef(null);
  const [place, setPlace] = useState(savedPlace);
  const [open, setOpen] = useState(false);
  const [pincode, setPincode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(box, open, close);

  const choose = async (find, failure) => {
    setError('');
    setLoading(true);
    try {
      const found = await find();
      if (!found) return setError('We could not find that place. Check the pincode.');
      localStorage.setItem('locationName', found.city);
      localStorage.setItem('userZipCode', found.pincode);
      setPlace(found);
      setPincode('');
      setOpen(false);
    } catch {
      setError(failure);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!/^[1-9][0-9]{5}$/.test(pincode)) return setError('Enter a 6-digit pincode.');
    choose(() => findByPincode(pincode), 'The pincode could not be checked. Please try again.');
  };

  return (
    <div ref={box} className="relative">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-11 items-center gap-2 rounded-full px-3 text-left text-sm hover:bg-mist">
        <MapPin className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
        <span className="max-w-36 truncate font-semibold">{place ? `${place.city} ${place.pincode}` : 'Set pincode'}</span>
      </button>
      {open && (
        <div role="dialog" aria-label="Choose your location" className="absolute left-0 top-full z-40 mt-2 w-80 rounded-2xl border border-line bg-white p-5 shadow-xl">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              aria-label="Pincode" inputMode="numeric" maxLength={6} placeholder="6-digit pincode" className="field min-w-0" value={pincode}
              onChange={(event) => { setPincode(event.target.value); setError(''); }}
            />
            <button className="btn-primary" disabled={loading}>Apply</button>
          </form>
          <button type="button" disabled={loading} className="btn mt-2 w-full text-brand-700 hover:bg-brand-50"
            onClick={() => choose(findByPosition, 'Your location could not be read. Enter your pincode instead.')}>
            <LocateFixed className="h-4 w-4" aria-hidden="true" /> Use my current location
          </button>
          <p role="status" className="text-sm text-clay">{loading ? <span className="text-muted">Checking…</span> : error}</p>
        </div>
      )}
    </div>
  );
};

export default DeliveryLocation;
