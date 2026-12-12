import {StimBank,SubInfo,TaskSettings,TrialBuilder,mountTaskApp,next_trial_id,
  parsePsyflowConfig,reset_trial_counter,set_trial_context,type CompiledTrial} from 'psyflow-web';
import {run_trial} from './src/run_trial';
import {buildBeats,SequenceRecord,protocol} from './src/utils';
type Settings=TaskSettings & Record<string,unknown>;

export function buildTrials(settings:Settings,stimBank:StimBank):CompiledTrial[] {
  reset_trial_counter();
  const trials:CompiledTrial[]=[];
  const wait=(id:string,stimId:string,vars:Record<string,unknown>={})=>{
    const trial=new TrialBuilder({trial_id:id,block_id:id,trial_index:-1,condition:id}).excludeFromReduced();
    const unit=trial.unit(stimId).addStim(stimBank.get_and_format(stimId,vars));
    set_trial_context(unit,{trial_id:id,phase:stimId,deadline_s:null,valid_keys:[String(settings.continue_key)],
      block_id:id,condition_id:id,task_factors:{stage:stimId},stim_id:stimId});
    unit.waitAndContinue({keys:[String(settings.continue_key)]});trials.push(trial.build());
  };
  wait('instruction','instruction');
  const {counts,...identity}=protocol(settings);
  counts.forEach((n,blockIndex)=>{
    const practice=blockIndex===0,blockId=practice?'practice':`main_${blockIndex}`;
    wait(`${blockId}_start`,practice?'practice_start':'block_start',
      {n_beats:n,block_number:blockIndex,main_blocks:Number(settings.main_blocks)});
    const record=new SequenceRecord();
    for(const plan of buildBeats(n,practice,Number(settings.beat_period))) {
      const trial=new TrialBuilder({trial_id:next_trial_id(),block_id:blockId,trial_index:plan.beat_index-1,condition:plan.condition_id});
      trial.setTrialState('block_idx',blockIndex);
      Object.entries(identity).forEach(([key,value])=>trial.setTrialState(key,value));
      trial.setTrialState('schedule_seed',Number(settings.overall_seed)+blockIndex);
      run_trial(trial,plan,{settings,stimBank,record,lastBeat:plan.beat_index===n});trials.push(trial.build());
    }
  });
  wait('good_bye','good_bye');return trials;
}

export async function main(root:HTMLElement):Promise<unknown> {
  const response=await fetch(new URL('./config/config.yaml',import.meta.url));
  if(!response.ok) throw new Error(`Config load failed: ${response.status}`);
  const parsed=parsePsyflowConfig(await response.text(),import.meta.url);
  const settings=TaskSettings.from_dict(parsed.task_config) as Settings;settings.triggers=parsed.trigger_config;
  const subInfo=new SubInfo(parsed.subform_config),stimBank=new StimBank(parsed.stim_config);
  return mountTaskApp({root,task_id:'H000116-random-number-generation-task',task_name:String(settings.task_name),
    settings,subInfo,stimBank,buildTrials:()=>buildTrials(settings,stimBank)});
}
export default main;
