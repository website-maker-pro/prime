import { useSiteContent } from '../hooks/useSiteContent';

export default function LiveReviews() {
  const { content } = useSiteContent();
  const { reviews } = content;

  if (!reviews.enabled || reviews.items.length === 0) {
    return null;
  }

  return (
    <section className="live-reviews-section section-pad" id="reviews" aria-labelledby="live-reviews-title">
      <div className="container">
        <div className="section-head section-head--split">
          <div>
            <p className="eyebrow">ПРАЙМ • ОТЗЫВЫ</p>
            <h2 id="live-reviews-title">{reviews.title || 'Отзывы клиентов'}</h2>
          </div>
          <p className="section-intro">Реальные впечатления гостей о стрижках, окрашивании и сервисе.</p>
        </div>

        <div className="live-reviews-grid">
          {reviews.items.map((review) => {
            const stars = Math.min(5, Math.max(1, Math.round(review.rating || 5)));
            return (
              <article className="live-review-card" key={review.id}>
                <div>
                  <div className="live-review-card__top">
                    <span className="live-review-card__stars" aria-label={`Оценка: ${stars} из 5`}>
                      {'★'.repeat(stars)}{'☆'.repeat(5 - stars)}
                    </span>
                    {review.branch && <span className="live-review-card__branch">{review.branch}</span>}
                  </div>
                  <p className="live-review-card__text" style={{ marginTop: '0.85rem' }}>
                    {review.text}
                  </p>
                </div>
                <div className="live-review-card__footer">
                  <span className="live-review-card__author">{review.author}</span>
                  {review.date && <span className="live-review-card__date">{review.date}</span>}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
