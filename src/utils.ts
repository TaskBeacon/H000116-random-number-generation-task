export function protocol(source:Record<string,unknown>) {
  if (source.total_blocks!==3 || source.total_trials!==210 || source.practice_beats!==10 ||
      source.main_blocks!==2 || source.main_beats!==100 || source.beat_period!==1 ||
      source.overall_seed!==116031 || source.continue_key!=='space' ||
      JSON.stringify(source.conditions)!=='["paced_rng"]' ||
      JSON.stringify(source.key_list)!==JSON.stringify(Array.from('0123456789'))) {
    throw new Error('Unexpected beat counts, pacing or keys');
  }
  const demo=source.preview_mode==='demo';
  const subject=String(source.subject_id);
  if(!/^[1-9][0-9]{2}$/.test(subject) || Number(subject)<101) throw new Error('Invalid subject ID');
  return {subject_id:subject, run_mode:demo?'demo':'human',synthetic_fixture:demo,
    counts:demo?[4,6,6]:[10,100,100]};
}

export interface BeatPlan {
  condition_id:string;beat_index:number;is_practice:boolean;cue_id:string;
  nominal_onset_s:number;beat_period_s:number;
}

export function buildBeats(n:number,isPractice=false,period=1):BeatPlan[] {
  return Array.from({length:n},(_,i)=>({condition_id:'paced_rng',beat_index:i+1,is_practice:isPractice,
    cue_id:i%2===0?'filled':'hollow',nominal_onset_s:i*period,beat_period_s:period}));
}

export function sequenceMetrics(sequence:Array<number|null>) {
  if(sequence.some(x=>x!==null&&(!Number.isInteger(x)||x<0||x>9))) throw new Error('Expected digit integers 0..9 or null');
  const valid=sequence.filter((x):x is number=>x!==null),n=valid.length;
  const freq=Array.from({length:10},(_,d)=>valid.filter(x=>x===d).length);
  const pairs:Array<[number,number]>=[];
  for(let i=1;i<sequence.length;i++) if(sequence[i-1]!==null&&sequence[i]!==null) pairs.push([sequence[i-1]!,sequence[i]!]);
  const matrix=Array.from({length:10},()=>Array(10).fill(0) as number[]);
  pairs.forEach(([a,b])=>matrix[a][b]++);
  const h=n?-freq.reduce((sum,f)=>sum+(f?(f/n)*Math.log2(f/n):0),0):null;
  const gapsBeat:number[]=[],gapsValid:number[]=[],last=new Map<number,[number,number]>();let validIndex=0;
  sequence.forEach((d,i)=>{if(d===null)return;const prev=last.get(d);if(prev){gapsBeat.push(i-prev[0]);gapsValid.push(validIndex-prev[1]);}last.set(d,[i,validIndex++]);});
  const count=pairs.length,asc=pairs.filter(([a,b])=>b-a===1).length,desc=pairs.filter(([a,b])=>b-a===-1).length,
    repeats=pairs.filter(([a,b])=>a===b).length;
  const histogram=(xs:number[])=>Object.fromEntries([...new Set(xs)].sort((a,b)=>a-b).map(k=>[String(k),xs.filter(x=>x===k).length]));
  const mean=(xs:number[])=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
  return {scheduled_beats:sequence.length,valid_responses:n,missed_beats:sequence.length-n,
    missed_proportion:sequence.length?(sequence.length-n)/sequence.length:null,digit_frequencies:freq,
    entropy_bits:h,redundancy_pct:h!==null?100*(1-h/Math.log2(10)):null,eligible_paced_pairs:count,
    ascending_count:asc,descending_count:desc,immediate_repeat_count:repeats,
    ascending_proportion:count?asc/count:null,descending_proportion:count?desc/count:null,
    counting_proportion:count?(asc+desc)/count:null,immediate_repeat_proportion:count?repeats/count:null,
    transition_counts:matrix,transition_probabilities:matrix.map(row=>{const total=row.reduce((a,b)=>a+b,0);return row.map(x=>total?x/total:null);}),
    first_order_difference_counts:Object.fromEntries(Array.from({length:19},(_,i)=>[String(i-9),pairs.filter(([a,b])=>b-a===i-9).length])),
    repetition_gap_beats:gapsBeat,repetition_gap_valid_responses:gapsValid,
    repetition_gap_beats_histogram:histogram(gapsBeat),repetition_gap_valid_histogram:histogram(gapsValid),
    mean_repetition_gap_beats:mean(gapsBeat),mean_repetition_gap_valid:mean(gapsValid)};
}

export class SequenceRecord {
  sequence:Array<number|null>=[];onsets:number[]=[];
  record(digit:number|null,onset:number,plan:BeatPlan,runtimeWindow:number) {
    const previous=this.sequence.length?this.sequence[this.sequence.length-1]:null;
    const prior=this.sequence.flatMap((x,i)=>digit!==null&&x===digit?[i]:[]);
    const validPrior=this.sequence.filter((x):x is number=>x!==null);
    const validLast=digit===null?-1:validPrior.lastIndexOf(digit);
    const eligible=previous!==null&&digit!==null;
    const gap=prior.length?this.sequence.length-prior[prior.length-1]:null;
    const validGap=validLast>=0?validPrior.length-validLast:null;
    const firstOnset=this.onsets.length?this.onsets[0]:onset;
    const interval=this.onsets.length?onset-this.onsets[this.onsets.length-1]:null;
    const relative=onset-firstOnset,planned=this.sequence.length*runtimeWindow;
    this.sequence.push(digit);this.onsets.push(onset);
    return {digit,missed_beat:digit===null,outcome:digit===null?'missed_beat':'generated',previous_beat_digit:previous,
      eligible_paced_pair:eligible,ascending_pair:eligible && (digit! - previous! === 1),
      descending_pair:eligible && (digit! - previous! === -1),immediate_repeat:eligible&&digit===previous,
      repetition_gap_beats:gap,repetition_gap_valid_responses:validGap,actual_onset_relative_s:relative,
      actual_interbeat_interval_s:interval,scheduled_onset_runtime_s:planned,onset_drift_s:relative-planned,
      cadence_error_s:interval!==null?interval-runtimeWindow:null,runtime_window_s:runtimeWindow,...plan};
  }
}
