"""Run before every delivery: builds, then runs every test. Exit code 1 if anything fails."""
import subprocess,sys,os
d=os.path.dirname(os.path.abspath(__file__));root=os.path.dirname(d)
subprocess.check_call([sys.executable,os.path.join(root,'build.py')])
bad=[t for t in ['probe','features','lit','rows','v011','v0111','v0112','v0120','v0130','v0131'] if subprocess.call([sys.executable,os.path.join(d,t+'.py')],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)]
print('ALL TESTS PASSED' if not bad else 'FAILED: '+', '.join(bad));sys.exit(1 if bad else 0)
