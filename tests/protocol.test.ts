import {describe,it,expect} from 'vitest';
import {protocol,sequenceMetrics,SequenceRecord,buildBeats} from '../src/utils';
const source={total_blocks:3,total_trials:210,practice_beats:10,main_blocks:2,main_beats:100,
  beat_period:1,overall_seed:116031,continue_key:'space',conditions:['paced_rng'],
  key_list:Array.from('0123456789'),subject_id:999};

describe('Paced RNG protocol',()=>{
  it('uses explicit demo mode only',()=>{
    expect(protocol(source).counts).toEqual([10,100,100]);
    expect(protocol({...source,preview_mode:'demo'})).toEqual({
      subject_id:'999',run_mode:'demo',synthetic_fixture:true,counts:[4,6,6]});
  });
  it('rejects altered windows, keys and counts',()=>{
    for(const update of [{beat_period:0.1},{total_trials:16},{key_list:['1']},{subject_id:100}])
      expect(()=>protocol({...source,...update})).toThrow();
  });
  it('handles zero, missed beats and resets without wrap',()=>{
    const record=new SequenceRecord();
    const rows=buildBeats(4).map((plan,i)=>record.record([0,0,null,1][i],12+i,plan,1));
    expect(rows[3].eligible_paced_pair).toBe(false);
    expect(rows[3].onset_drift_s).toBe(0);
    expect(sequenceMetrics(record.sequence).immediate_repeat_count).toBe(1);
    expect(sequenceMetrics([9,0]).counting_proportion).toBe(0);
    expect(sequenceMetrics([null,null]).entropy_bits).toBeNull();
  });
});
