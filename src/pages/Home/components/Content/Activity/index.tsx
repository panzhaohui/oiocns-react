import React, { useEffect, useState } from 'react';
import orgCtrl from '@/ts/controller';
import { GroupActivity, ICompany, IGroup } from '@/ts/core';
import GroupActivityItem from './group';

const NewActivity: React.FC = () => {
  const [center, setCenter] = useState(<></>);
  useEffect(() => {
    orgCtrl.home.current.loadMembers().then(() => {
      const sessions = orgCtrl.home.current.chats;
      if (orgCtrl.home.current.typeName === '单位') { 
        (orgCtrl.home.current as ICompany).groups.map((item: IGroup) => {
          sessions.push(...item.chats);
        });
      } else {
        const friendsActivitys = [
          orgCtrl.user.session,
          ...orgCtrl.user.memberChats
        ];
        sessions.push(...friendsActivitys)
      }
      let activitys = sessions.map((i) => i.activity);
      activitys = activitys.filter((a, i) => activitys.indexOf(a) === i);
      const cohortActivity = new GroupActivity(orgCtrl.user, activitys, true);
      setCenter(<GroupActivityItem activity={cohortActivity} />);
    });
  }, []);
  return <>{center}</>;
};

export default NewActivity;
