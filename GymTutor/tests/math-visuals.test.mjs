import test from 'node:test';
import assert from 'node:assert/strict';
import '../static/visuals.js';
const {evaluate,compute,sampleCurve}=globalThis.GymVisuals;
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-9,`${actual} ≠ ${expected}`);

test('affine values, constant function and negative slope',()=>{
  close(evaluate('linear',{a:2,b:-3},4),5);
  close(evaluate('linear',{a:0,b:7},-100),7);
  assert.match(compute('linear',{a:-2,b:1}).insight,/diminue de 2/);
});
test('quadratic vertex, roots and degenerate coefficient',()=>{
  const result=compute('quadratic',{a:2,h:3,k:-8,x:5});
  assert.deepEqual(result.vertex,[3,-8]);assert.deepEqual(result.roots,[1,5]);close(result.y,0);
  assert.deepEqual(compute('quadratic',{a:1,k:2}).roots,[]);
  assert.equal(compute('quadratic',{a:0,k:0}).roots,'all');
  assert.equal(compute('quadratic',{a:0,k:2}).vertex,null);
});
test('domains do not invent negative square roots or a value at a pole',()=>{
  assert.ok(Number.isNaN(evaluate('families',{family:'sqrt'},-1)));
  assert.ok(Number.isNaN(evaluate('families',{family:'inverse'},0)));
  close(evaluate('families',{family:'absolute'},-3),3);
  close(evaluate('families',{family:'cube'},-2),-8);
});
test('logarithms, exponentials and invalid bases',()=>{
  close(evaluate('exponential',{family:'log',base:2},8),3);
  close(evaluate('exponential',{family:'exp',base:.5},2),.25);
  assert.ok(Number.isNaN(evaluate('exponential',{family:'log',base:2},0)));
  assert.ok(Number.isNaN(evaluate('exponential',{family:'log',base:1},3)));
});
test('trigonometric period and forbidden tangent argument',()=>{
  close(evaluate('trigonometry',{family:'sin',A:2,omega:2},Math.PI/4),2);
  close(compute('trigonometry',{family:'cos',omega:2}).period,Math.PI);
  close(compute('trigonometry',{family:'tan',omega:2}).period,Math.PI/2);
  assert.ok(Number.isNaN(evaluate('trigonometry',{family:'tan',omega:1},Math.PI/2)));
});
test('curves never join inverse or tangent across a vertical asymptote',()=>{
  const inverse=sampleCurve('families',{family:'inverse'},-5,5,400);
  assert.equal(inverse.length,2);
  for(const segment of inverse)assert.ok(segment.every(([x])=>x<0)||segment.every(([x])=>x>0));
  const tangent=sampleCurve('trigonometry',{family:'tan',omega:1},-Math.PI,Math.PI,400);
  assert.equal(tangent.length,3);
  for(const segment of tangent){const branches=new Set(segment.map(([x])=>Math.floor((x+Math.PI/2)/Math.PI)));assert.equal(branches.size,1);}
});
test('sequences use rank zero and remain discrete',()=>{
  close(evaluate('sequence',{kind:'arithmetic',initial:3,difference:2},4),11);
  close(evaluate('sequence',{kind:'geometric',initial:3,ratio:2},4),48);
  close(evaluate('sequence',{kind:'geometric',initial:3,ratio:0},0),3);
  assert.ok(Number.isNaN(evaluate('sequence',{},1.5)));
});
test('systems distinguish intersection, parallel and coincident lines',()=>{
  assert.deepEqual(compute('system',{a:1,b:0}).intersection,[1,1]);
  assert.equal(compute('system',{a:-1,b:2}).solutionType,'infinite');
  assert.equal(compute('system',{a:-1,b:1}).solutionType,'none');
});
test('ellipse and hyperbola use different focal formulas',()=>{
  close(compute('conics',{shape:'ellipse',a:5,b:3}).focalDistance,4);
  close(compute('conics',{shape:'ellipse',a:3,b:5}).focalDistance,4);
  close(compute('conics',{shape:'hyperbola',a:3,b:4}).focalDistance,5);
  close(compute('conics',{shape:'circle',a:3}).focalDistance,0);
});
