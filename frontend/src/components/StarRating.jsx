import React from 'react';

export default function StarRating({ value = 0, onChange, readOnly = false }) {
  const stars = [1, 2, 3, 4, 5];
  return (
    <span className={`star-rating ${readOnly ? 'read-only' : ''}`}>
      {stars.map((s) => (
        <span
          key={s}
          className={`star ${s <= Math.round(value) ? 'filled' : ''}`}
          onClick={() => !readOnly && onChange && onChange(s)}
        >
          &#9733;
        </span>
      ))}
    </span>
  );
}
