import Logo from './Logo';

const AuthCard = ({ title, children, footer }) => (
  <main className="flex min-h-screen flex-col items-center gap-8 bg-mist px-4 py-10 sm:py-16">
    <Logo />
    <div className="w-full max-w-md rounded-3xl border border-line bg-white p-6 sm:p-8">
      <h1 className="mb-6 text-3xl font-bold">{title}</h1>
      {children}
    </div>
    {footer && <p className="text-muted">{footer}</p>}
  </main>
);

export default AuthCard;
