import { MapPinOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import Message from '../Components/UI/Message';

const NotFound = () => (
  <Message icon={MapPinOff} title="Page not found">
    <p>The address may be mistyped, or the page has moved.</p>
    <Link to="/" className="btn-primary">Go to the home page</Link>
  </Message>
);

export default NotFound;
