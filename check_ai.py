import sys
import agents as a

def check():
    if not a.ENABLED:
        print("No keys configured. Edit .env next to agents.py.")
        return 1
    failures=0
    for name in a.ENABLED:
        result,status=a.invoke(name,a.Draft,"Extract required and preferred technical skills. Use exactly the skill names in the input. Use [] for manual_review when no other clauses exist.","Python required. SQL preferred.")
        if result is not None:
            actual={(r.skill.casefold(),r.priority) for r in result.requirements}
            status="PASS" if actual=={("python","required"),("sql","preferred")} and len(result.requirements)==2 else "response received, incorrect skills"
        print(name, a.PROVIDERS[name][1], status)
        failures+=status!="PASS"
    return int(bool(failures))

if __name__=="__main__":
    sys.exit(check())
