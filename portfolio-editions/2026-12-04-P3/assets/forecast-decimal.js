// Exact base-ten operations for the presentation budget. Native decision records are inputs.
'use strict';
window.CDSDecimal = (() => {
  const ten = places => 10n ** BigInt(places);
  const grouping = new Intl.NumberFormat('en-US', {maximumFractionDigits:0});
  class Decimal {
    constructor(units, places) {
      this.units = units;
      this.places = places;
    }
    static from(value) {
      if (value == null || value === '') return null;
      if (value instanceof Decimal) return value;
      const match = /^(-?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(String(value));
      if (!match || !(match[2] || match[3])) return null;
      const fraction = match[3] || '';
      const digits = (match[2] || '0') + fraction;
      return new Decimal(BigInt(match[1]+digits), fraction.length-Number(match[4] || 0));
    }
    plus(other) {
      if (this.units===0n) return other;
      if (other.units===0n) return this;
      const places = Math.max(this.places, other.places);
      return new Decimal(this.units*ten(places-this.places)+other.units*ten(places-other.places),places);
    }
    negated() { return new Decimal(-this.units,this.places); }
    absolute() { return this.units < 0n ? this.negated() : this; }
    times(other) { return new Decimal(this.units*other.units,this.places+other.places); }
    scaled(places) { return new Decimal(this.units,this.places+places); }
    roundedUnits(places) {
      if (this.places <= places) return this.units*ten(places-this.places);
      const absolute = this.units < 0n ? -this.units : this.units;
      if (absolute===0n || this.places-places > absolute.toString().length) return 0n;
      const divisor = ten(this.places-places);
      const rounded = (absolute + divisor/2n)/divisor;
      return this.units < 0n ? -rounded : rounded;
    }
    currency() {
      const cents=this.roundedUnits(2);
      const absolute=cents<0n?-cents:cents;
      return (cents<0n?'-$':'$')+grouping.format(absolute/100n)+'.'+String(absolute%100n).padStart(2,'0');
    }
    valueOf() { return Number(this.units.toString()+'e'+(-this.places)); }
  }
  const valid = value => value instanceof Decimal || Number.isFinite(value);
  const add = (...values) => values.every(valid) ? values.map(Decimal.from).reduce((a,b)=>a.plus(b)) : null;
  const subtract = (a,b) => valid(a)&&valid(b) ? Decimal.from(a).plus(Decimal.from(b).negated()) : null;
  const multiply = (...values) => values.every(valid) ? values.map(Decimal.from).reduce((a,b)=>a.times(b)) : null;
  return {Decimal,valid,add,subtract,multiply};
})();
