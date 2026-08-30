"""Validate actual exported synthetic browser run with canonical Python analytics."""
from pathlib import Path
import csv,json,sys,importlib.util,math

h=Path(__file__).resolve().parents[1];t=h.parent/'T000116-random-number-generation-task';v=h/'references/validation'
spec=importlib.util.spec_from_file_location('canonical_rng',t/'src/utils.py');u=importlib.util.module_from_spec(spec);sys.modules[spec.name]=u;spec.loader.exec_module(u)
rows=json.loads((v/'browser_reduced.json').read_text(encoding='utf-8'))
raw=[json.loads(s) for s in (v/'browser_raw.jsonl').read_text(encoding='utf-8').splitlines()]
def compare(a,b,path='root'):
    if isinstance(a,dict):
        assert a.keys()==b.keys(),path
        for k in a:compare(a[k],b[k],path+'.'+k)
    elif isinstance(a,list):
        assert len(a)==len(b),path
        for i,(x,y) in enumerate(zip(a,b)):compare(x,y,path+f'[{i}]')
    elif isinstance(a,(float,int)) and not isinstance(a,bool):
        assert math.isclose(a,b,rel_tol=1e-9,abs_tol=1e-8),(path,a,b)
    else:assert a==b,(path,a,b)
assert len(rows)==210 and len(raw)==215
assert [r['trial_id'] for r in rows]==list(range(1,211))
assert sum(r['unit_label']=='generation' for r in raw)==210
summaries=[]
for block,count,practice in [('practice',10,True),('main_1',100,False),('main_2',100,False)]:
    group=[r for r in rows if r['block_id']==block];assert len(group)==count
    plans=u.build_beats(count,['paced_rng'],is_practice=practice);record=u.SequenceRecord()
    for row,plan in zip(group,plans):
        expected=record.record(row['digit'],row['generation_onset_time_global'],plan,1)
        for key,val in expected.items():compare(val,row[key],key)
        assert row['generation_stim_id']==plan.cue_id
        assert row['generation_duration']==1
        assert row['generation_close_time']>=.99
        assert row['generation_phase']=='generation'
        assert row['generation_hit']==(row['digit'] is not None)
        assert row['generation_timeout_triggered']==row['missed_beat']
        assert row['timing_clock']=='epoch_seconds_millisecond_resolution'
        if row['digit'] is not None:
            assert int(row['generation_response'])==row['digit']
            assert 0<=row['generation_rt']<1
            assert row['generation_response_count']==1
        if row['actual_interbeat_interval_s'] is not None:
            assert .99<=row['actual_interbeat_interval_s']<=1.1
    expected_summary=dict(block_id=block,is_practice=practice,**u.sequence_metrics(record.sequence))
    compare(expected_summary,json.loads(group[-1]['block_summary']),block+'.summary')
    assert all('block_summary' not in row for row in group[:-1])
    summaries.append(expected_summary)
assert summaries[0]['missed_beats']==10
assert summaries[1]['counting_proportion']>0
assert summaries[2]['immediate_repeat_proportion']==1
assert all(r['digit'] in (None,5) for r in rows if r['block_id']=='main_2')
with (v/'browser_reduced.csv').open(encoding='utf-8-sig',newline='') as f:
    csvrows=list(csv.DictReader(f));assert len(csvrows)==210
    assert [int(r['trial_id']) for r in csvrows]==list(range(1,211))
result=dict(status='pass',synthetic_data=True,reduced_rows=210,raw_rows=215,block_reset=True,
    per_beat_canonical_parity=True,block_summary_canonical_parity=True,first_key_retained=True,
    full_response_windows=True,missed_beats=sum(r['missed_beat'] for r in rows),
    max_interval_s=max(r['actual_interbeat_interval_s'] or 0 for r in rows),
    max_abs_drift_s=max(abs(r['onset_drift_s']) for r in rows),
    max_abs_cadence_error_s=max(abs(r['cadence_error_s'] or 0) for r in rows),
    clock_warnings=sum(r['browser_clock_or_cadence_warning'] for r in rows),
    note='Sequential browser windows accumulate scheduling overhead. Drift is explicitly exported; not calibrated physical timing.')
(v/'browser_validation.json').write_text(json.dumps(result,indent=2),encoding='utf-8');print(json.dumps(result,indent=2))
