import json, sys, re
t = sys.stdin.read(); d = json.loads(t[t.index('{'):t.rindex('}') + 1])
print(f"measured_I={d['input_i']}:measured_TP={d['input_tp']}:measured_LRA={d['input_lra']}:measured_thresh={d['input_thresh']}:offset={d['target_offset']}")
