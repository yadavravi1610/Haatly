// A centred message for empty and "not found" pages
const Message = ({ icon: Icon, title, children }) => (
  <section className="shop-width flex flex-col items-center gap-4 py-20 text-center">
    {Icon && <span className="rounded-full bg-brand-50 p-5 text-brand-700"><Icon className="h-9 w-9" aria-hidden="true" /></span>}
    <h1 className="text-3xl font-bold">{title}</h1>
    <div className="flex max-w-md flex-col items-center gap-5 text-muted">{children}</div>
  </section>
);

export default Message;
