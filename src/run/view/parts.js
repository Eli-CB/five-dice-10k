import React from "react";
import { inkInfo } from "../dice";
import { LABELS, LABEL_SPACES } from "../labels";
import { MATCHES } from "../matches";
import { cardText } from "../offers";
import { Icon } from "./Icons";
import { LabelArt, MatchArt } from "./LabelArt";
import { RunDie } from "./RunDie";
import { fxText } from "./words";

// Pieces shared by the screens of a run.

export const DieStrip = ({ die }) => (
  <span className="dieStrip">
    {die.faces.map((face, i) => (
      <RunDie key={i} {...face} />
    ))}
  </span>
);

const cardArt = (card) => {
  switch (card.kind) {
    case "ink":
      return <RunDie v={1} ink={card.ink} />;
    case "carve":
      return <RunDie v={card.v} />;
    case "scrub":
      return <RunDie v={1} ink="soot" />;
    case "level":
      return (
        <span className="levelArt">
          <Icon name="up" />
        </span>
      );
    case "match":
      return <MatchArt id={card.id} />;
    case "label":
      return <LabelArt id={card.id} />;
    default:
      return <Icon name="dice" />;
  }
};

// Something to pick or buy, as one wide button.
export const Card = ({ run, card, price, disabled, gone, onClick }) => {
  const { type, name, text } = cardText(run, card);
  return (
    <button
      type="button"
      className={`offer for-${card.kind}${gone ? " gone" : ""}`}
      disabled={disabled || gone}
      onClick={onClick}
    >
      {card.kind === "die" ? null : (
        <span className="art">{cardArt(card)}</span>
      )}
      <span className="about">
        <small className={`type ${type}`}>{type}</small>
        <b>{name}</b>
        {card.kind === "die" && <DieStrip die={card.die} />}
        <span className="text">{text}</span>
        {card.kind === "die" && <InkNotes faces={card.die.faces} />}
      </span>
      {price !== undefined && (
        <span className="price">
          {gone ? (
            "Sold"
          ) : (
            <>
              <Icon name="coin" />
              {price}
            </>
          )}
        </span>
      )}
    </button>
  );
};

// Explains the inks on these faces.
export const InkNotes = ({ faces }) => {
  const inks = [...new Set(faces.map((f) => f.ink).filter(Boolean))];
  return inks.map((ink) => (
    <small key={ink} className="inkNote">
      {inkInfo(ink).name}: {inkInfo(ink).text}
    </small>
  ));
};

// The player's own matchbox: five labels and a few matches.
export const BoxRow = ({ run, beat, onLabel, onMatch, struck }) => {
  const by = beat && beat.by ? beat.by.label : undefined;
  return (
    <div className="boxRow">
      <div className="spaces labels">
        {Array.from({ length: LABEL_SPACES }, (_, i) => {
          const label = run.labels[i];
          if (!label) return <span key={i} className="space" />;
          return (
            <button
              key={i}
              type="button"
              className={by === i ? "space full fires" : "space full"}
              aria-label={LABELS[label.id].name}
              onClick={() => onLabel(i)}
            >
              <LabelArt id={label.id} />
              {by === i && beat.fx && <em>{fxText(beat.fx)}</em>}
            </button>
          );
        })}
      </div>
      <div className="spaces matches">
        {Array.from({ length: run.matchSpaces }, (_, i) =>
          run.matches[i] ? (
            <button
              key={i}
              type="button"
              className={struck === i ? "space full struck" : "space full"}
              aria-label={`Match: ${MATCHES[run.matches[i]].name}`}
              onClick={() => onMatch(i)}
            >
              <MatchArt id={run.matches[i]} />
            </button>
          ) : (
            <span key={i} className="space" />
          ),
        )}
      </div>
    </div>
  );
};

// The heading of a stop.
export const Heading = ({ title, children }) => (
  <div className="heading">
    <h2>{title}</h2>
    {children && <p>{children}</p>}
  </div>
);
