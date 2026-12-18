import { approvedTestimonials } from "@/lib/public-data";
import { demo } from "@/lib/env";
export async function Testimonials() {
  const reviews = await approvedTestimonials();
  if (!reviews.length && !demo) return null;
  return (
    <section className="wrap section">
      <h2>Customer notes</h2>
      {reviews.length ? (
        <div className="three subsection">
          {reviews.map((r, i) => (
            <blockquote key={i} className="panel">
              <p>{r.body}</p>
              <small>
                {r.name} · {r.rating}/5
              </small>
            </blockquote>
          ))}
        </div>
      ) : (
        <p>
          Development placeholder. Verified customer feedback will appear here
          after moderation.
        </p>
      )}
    </section>
  );
}
