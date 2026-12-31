import { Dices } from 'lucide-react';
import { COLOR_SWATCHES, PATTERN_DEFINITIONS } from '../data/constants';
import {
  buildSvgPaintDefMarkup,
  normalizeToHex6,
  pickRandomColorPair,
  pickRandomFillPaint,
} from '../services/svgColorUtils';
import type { FillPaint, PatternKind } from '../types/storybook';

interface FillPaintPickerProps {
  value: FillPaint;
  onChange: (next: FillPaint, commitHistory?: boolean) => void;
  onCommitHistory?: () => void;
  allowTransparent?: boolean;
  isTransparent?: boolean;
  onSetTransparent?: () => void;
  idPrefix: string;
  compact?: boolean;
}

export function FillPaintPicker({
  value,
  onChange,
  onCommitHistory,
  allowTransparent = false,
  isTransparent = false,
  onSetTransparent,
  idPrefix,
  compact = false,
}: FillPaintPickerProps) {
  const mode = value.kind;
  const solidHex =
    value.kind === 'solid'
      ? normalizeToHex6(value.color) ?? '#EF4444'
      : value.kind === 'gradient'
        ? normalizeToHex6(value.from) ?? '#EF4444'
        : normalizeToHex6(value.baseColor) ?? '#EF4444';

  const switchMode = (nextMode: 'solid' | 'gradient' | 'pattern') => {
    if (nextMode === 'solid') {
      onChange({ kind: 'solid', color: solidHex }, true);
    } else if (nextMode === 'gradient') {
      const from = value.kind === 'gradient' ? value.from : solidHex;
      const to =
        value.kind === 'gradient'
          ? value.to
          : value.kind === 'pattern'
            ? value.patternColor
            : pickRandomColorPair([from]).secondary;
      onChange({ kind: 'gradient', from, to, angle: value.kind === 'gradient' ? value.angle : 135 }, true);
    } else {
      const baseColor = value.kind === 'pattern' ? value.baseColor : solidHex;
      const patternColor =
        value.kind === 'pattern'
          ? value.patternColor
          : value.kind === 'gradient'
            ? value.to
            : '#FFFFFF';
      onChange(
        {
          kind: 'pattern',
          pattern: value.kind === 'pattern' ? value.pattern : 'polka-dots',
          baseColor,
          patternColor,
          scale: value.kind === 'pattern' ? value.scale : 2,
        },
        true,
      );
    }
  };

  return (
    <div className={`fill-paint-picker ${compact ? 'is-compact' : ''}`} id={`${idPrefix}-picker`}>
      <div className="fill-paint-tabs-row">
        <div className="segmented fill-paint-tabs" role="tablist" aria-label="Fill style">
          <button
            type="button"
            id={`${idPrefix}-mode-solid`}
            className={!isTransparent && mode === 'solid' ? 'active' : ''}
            onClick={() => switchMode('solid')}
          >
            Solid
          </button>
          <button
            type="button"
            id={`${idPrefix}-mode-gradient`}
            className={!isTransparent && mode === 'gradient' ? 'active' : ''}
            onClick={() => switchMode('gradient')}
          >
            Gradient
          </button>
          <button
            type="button"
            id={`${idPrefix}-mode-pattern`}
            className={!isTransparent && mode === 'pattern' ? 'active' : ''}
            onClick={() => switchMode('pattern')}
          >
            Pattern
          </button>
        </div>
        <button
          type="button"
          id={`${idPrefix}-randomize`}
          className="btn btn-sm btn-icon"
          style={{ width: 28, height: 28, flexShrink: 0 }}
          title={`Randomize ${mode}`}
          aria-label={`Randomize ${mode}`}
          onClick={() => onChange(pickRandomFillPaint(mode), true)}
        >
          <Dices size={13} />
        </button>
      </div>

      {allowTransparent && onSetTransparent && (
        <button
          type="button"
          className={`btn btn-sm ${isTransparent ? 'btn-primary' : ''}`}
          style={{ height: 24, fontSize: 11, alignSelf: 'flex-start' }}
          onClick={onSetTransparent}
        >
          {isTransparent ? '✓ No Fill (Transparent)' : 'Set Transparent'}
        </button>
      )}

      {!isTransparent && value.kind === 'solid' && (
        <div className="fill-paint-solid-body">
          <div className="fill-paint-color-row">
            <input
              id={`${idPrefix}-solid-input`}
              type="color"
              value={solidHex}
              onChange={(e) => onChange({ kind: 'solid', color: e.target.value.toUpperCase() }, false)}
              onBlur={() => onCommitHistory?.()}
              className="fill-paint-native-color"
            />
            <span className="fill-paint-hex">{solidHex}</span>
          </div>
          <div className="swatch-grid">
            {COLOR_SWATCHES.slice(0, compact ? 12 : 16).map((hex) => (
              <button
                key={hex}
                type="button"
                className={`swatch ${solidHex === hex.toUpperCase() ? 'active' : ''}`}
                style={{ background: hex }}
                onClick={() => onChange({ kind: 'solid', color: hex }, true)}
                aria-label={hex}
              />
            ))}
          </div>
        </div>
      )}

      {!isTransparent && value.kind === 'gradient' && (
        <div className="fill-paint-grad-body">
          <div className="fill-paint-pair-row">
            <label className="fill-paint-labeled-color">
              <span>From</span>
              <input
                type="color"
                value={normalizeToHex6(value.from) ?? '#EF4444'}
                onChange={(e) =>
                  onChange({ ...value, from: e.target.value.toUpperCase() }, false)
                }
                onBlur={() => onCommitHistory?.()}
                className="fill-paint-native-color"
              />
            </label>
            <label className="fill-paint-labeled-color">
              <span>To</span>
              <input
                type="color"
                value={normalizeToHex6(value.to) ?? '#3B82F6'}
                onChange={(e) =>
                  onChange({ ...value, to: e.target.value.toUpperCase() }, false)
                }
                onBlur={() => onCommitHistory?.()}
                className="fill-paint-native-color"
              />
            </label>
          </div>
          <div className="fill-paint-slider-row">
            <span>Angle ({value.angle}°)</span>
            <input
              type="range"
              min={0}
              max={360}
              step={15}
              value={value.angle}
              onChange={(e) => onChange({ ...value, angle: Number(e.target.value) }, false)}
              onPointerUp={() => onCommitHistory?.()}
            />
          </div>
        </div>
      )}

      {!isTransparent && value.kind === 'pattern' && (
        <div className="fill-paint-pattern-body">
          <div className="fill-paint-pattern-caption">
            Pattern: <strong>{PATTERN_DEFINITIONS.find((d) => d.id === value.pattern)?.label ?? value.pattern}</strong>
          </div>
          <div className="fill-paint-pattern-grid">
            {PATTERN_DEFINITIONS.map((def) => {
              const active = value.pattern === def.id;
              const previewId = `${idPrefix}-pv-${def.id}`;
              const defMarkup = buildSvgPaintDefMarkup(
                previewId,
                {
                  kind: 'pattern',
                  pattern: def.id as PatternKind,
                  baseColor: value.baseColor,
                  patternColor: value.patternColor,
                  scale: 2,
                },
                32,
              );
              return (
                <button
                  key={def.id}
                  type="button"
                  id={`${idPrefix}-pat-${def.id}`}
                  className={`pattern-chip ${active ? 'active' : ''}`}
                  title={def.label}
                  aria-label={def.label}
                  onClick={() => onChange({ ...value, pattern: def.id }, true)}
                >
                  <svg
                    viewBox="0 0 32 32"
                    className="pattern-chip-svg"
                    aria-hidden="true"
                    dangerouslySetInnerHTML={{
                      __html: `<defs>${defMarkup}</defs><rect width="32" height="32" fill="url(#${previewId})"/>`,
                    }}
                  />
                </button>
              );
            })}
          </div>

          <div className="fill-paint-pair-row">
            <label className="fill-paint-labeled-color">
              <span>Base</span>
              <input
                type="color"
                value={normalizeToHex6(value.baseColor) ?? '#EF4444'}
                onChange={(e) =>
                  onChange({ ...value, baseColor: e.target.value.toUpperCase() }, false)
                }
                onBlur={() => onCommitHistory?.()}
                className="fill-paint-native-color"
              />
            </label>
            <label className="fill-paint-labeled-color">
              <span>Pattern</span>
              <input
                type="color"
                value={normalizeToHex6(value.patternColor) ?? '#FFFFFF'}
                onChange={(e) =>
                  onChange({ ...value, patternColor: e.target.value.toUpperCase() }, false)
                }
                onBlur={() => onCommitHistory?.()}
                className="fill-paint-native-color"
              />
            </label>
          </div>

          <div className="fill-paint-slider-row">
            <span>Size ({value.scale})</span>
            <input
              type="range"
              min={1}
              max={5}
              step={0.5}
              value={value.scale}
              onChange={(e) => onChange({ ...value, scale: Number(e.target.value) }, false)}
              onPointerUp={() => onCommitHistory?.()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
