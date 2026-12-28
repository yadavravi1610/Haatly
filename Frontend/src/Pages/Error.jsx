import { CloudOff } from 'lucide-react';
import Logo from '../Components/UI/Logo';
import Message from '../Components/UI/Message';

const ErrorPage = () => (
  <>
    <div className="shop-width flex border-b border-line py-4"><Logo /></div>
    <Message icon={CloudOff} title="Something went wrong">
      <p>This page could not be loaded. Check your connection and try again.</p>
      <button type="button" onClick={() => window.location.reload()} className="btn-primary">Try again</button>
    </Message>
  </>
);

export default ErrorPage;
