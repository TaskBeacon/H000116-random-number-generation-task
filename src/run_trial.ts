import {set_trial_context,type TrialBuilder,type TaskSettings,type StimBank} from 'psyflow-web';
import {SequenceRecord,sequenceMetrics,type BeatPlan} from './utils';
type Settings=TaskSettings & Record<string,unknown>;

export function run_trial(trial:TrialBuilder,plan:BeatPlan,
  {settings,stimBank,record,lastBeat}:{settings:Settings;stimBank:StimBank;record:SequenceRecord;lastBeat:boolean}):TrialBuilder {
  const trigger=settings.triggers as Record<string,number>;
  Object.entries(plan).forEach(([k,v])=>trial.setTrialState(k,v));
  const unit=trial.unit('generation').addStim(stimBank.get(plan.cue_id));
  set_trial_context(unit,{trial_id:trial.trial_id,phase:'generation',deadline_s:plan.beat_period_s,
    valid_keys:settings.key_list,block_id:trial.block_id,condition_id:plan.condition_id,
    task_factors:{...plan},stim_id:plan.cue_id});
  unit.captureResponse({keys:settings.key_list,duration:plan.beat_period_s,terminate_on_response:false,
    onset_trigger:trigger.generation_onset,response_trigger:Object.fromEntries(settings.key_list.map(k=>[k,trigger['digit_'+k]])),
    timeout_trigger:trigger.missed_beat}).to_dict();
  trial.finalize((snapshot,_runtime,helpers)=>{
    const stage=snapshot.units.generation,response=stage.response as string|null;
    const onset=stage.onset_time_monotonic_s;
    if(typeof onset!=='number'||!Number.isFinite(onset))throw new Error('Missing monotonic beat onset');
    const data=record.record(response===null?null:Number(response),onset,plan,plan.beat_period_s);
    Object.entries(data).forEach(([k,v])=>helpers.setTrialState(k,v));
    helpers.setTrialState('timing_clock','performance_monotonic');
    helpers.setTrialState('browser_clock_or_cadence_warning',data.actual_interbeat_interval_s!==null &&
      (data.actual_interbeat_interval_s<=0 || Math.abs(data.cadence_error_s!)>0.1));
    if(lastBeat) helpers.setTrialState('block_summary',JSON.stringify({block_id:trial.block_id,
      is_practice:plan.is_practice,...sequenceMetrics(record.sequence)}));
  });
  return trial;
}
