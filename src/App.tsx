import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { DemoPage } from './pages/DemoPage';
import { CampusPage } from './pages/CampusPage';
import { Lesson41Page } from './pages/Lesson41Page';
import { Lesson42Page } from './pages/Lesson42Page';
import { Lesson43Page } from './pages/Lesson43Page';
import { Lesson44Page } from './pages/Lesson44Page';
import { Lesson45Page } from './pages/Lesson45Page';
import { Lesson46Page } from './pages/Lesson46Page';
import { Lesson47Page } from './pages/Lesson47Page';
import { OperatorLessonPage } from './pages/OperatorLessonPage';
import { OPERATOR_LESSONS } from './lib/sqlSimulator/operatorLessonsContent';
import { GroupingLessonPage } from './pages/GroupingLessonPage';
import { GROUPING_LESSONS } from './lib/sqlSimulator/groupingLessonsContent';
import { JoinsLessonPage } from './pages/JoinsLessonPage';
import { JOINS_LESSONS } from './lib/sqlSimulator/joinsLessonsContent';
import { SubqueriesLessonPage } from './pages/SubqueriesLessonPage';
import { SUBQUERIES_LESSONS } from './lib/sqlSimulator/subqueriesLessonsContent';
import { DmlLessonPage } from './pages/DmlLessonPage';
import { DML_LESSONS } from './lib/sqlSimulator/dmlLessonsContent';
import { DdlLessonPage } from './pages/DdlLessonPage';
import { DDL_LESSONS } from './lib/sqlSimulator/ddlLessonsContent';
import { FunctionsLessonPage } from './pages/FunctionsLessonPage';
import { FUNCTIONS_LESSONS } from './lib/sqlSimulator/functionsLessonsContent';
import { ViewsLessonPage } from './pages/ViewsLessonPage';
import { VIEWS_LESSONS } from './lib/sqlSimulator/viewsLessonsContent';
import { ProceduresLessonPage } from './pages/ProceduresLessonPage';
import { PROCEDURES_LESSONS } from './lib/sqlSimulator/proceduresLessonsContent';
import { StoredFunctionsLessonPage } from './pages/StoredFunctionsLessonPage';
import { STORED_FUNCTIONS_LESSONS } from './lib/sqlSimulator/storedFunctionsLessonsContent';
import { TriggersLessonPage } from './pages/TriggersLessonPage';
import { TRIGGERS_LESSONS } from './lib/sqlSimulator/triggersLessonsContent';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/demo" element={<DemoPage />} />
        <Route path="/campus" element={<CampusPage />} />
        <Route path="/campus/leccion-4-1" element={<Lesson41Page />} />
        <Route
          path="/leccion-4-1"
          element={<Navigate to="/campus/leccion-4-1" replace />}
        />
        <Route path="/campus/leccion-4-2" element={<Lesson42Page />} />
        <Route
          path="/leccion-4-2"
          element={<Navigate to="/campus/leccion-4-2" replace />}
        />
        <Route path="/campus/leccion-4-3" element={<Lesson43Page />} />
        <Route
          path="/leccion-4-3"
          element={<Navigate to="/campus/leccion-4-3" replace />}
        />
        <Route path="/campus/leccion-4-4" element={<Lesson44Page />} />
        <Route
          path="/leccion-4-4"
          element={<Navigate to="/campus/leccion-4-4" replace />}
        />
        <Route path="/campus/leccion-4-5" element={<Lesson45Page />} />
        <Route
          path="/leccion-4-5"
          element={<Navigate to="/campus/leccion-4-5" replace />}
        />
        <Route path="/campus/leccion-4-6" element={<Lesson46Page />} />
        <Route
          path="/leccion-4-6"
          element={<Navigate to="/campus/leccion-4-6" replace />}
        />
        <Route path="/campus/leccion-4-7" element={<Lesson47Page />} />
        <Route
          path="/leccion-4-7"
          element={<Navigate to="/campus/leccion-4-7" replace />}
        />
        {OPERATOR_LESSONS.map((lesson) => (
          <Route
            key={lesson.path}
            path={lesson.path}
            element={<OperatorLessonPage lessonKey={lesson.key} />}
          />
        ))}
        {OPERATOR_LESSONS.map((lesson) => (
          <Route
            key={lesson.aliasPath}
            path={lesson.aliasPath}
            element={<Navigate to={lesson.path} replace />}
          />
        ))}
        {GROUPING_LESSONS.map((lesson) => (
          <Route
            key={lesson.path}
            path={lesson.path}
            element={<GroupingLessonPage lessonKey={lesson.key} />}
          />
        ))}
        {GROUPING_LESSONS.map((lesson) => (
          <Route
            key={lesson.aliasPath}
            path={lesson.aliasPath}
            element={<Navigate to={lesson.path} replace />}
          />
        ))}
        {JOINS_LESSONS.map((lesson) => (
          <Route
            key={lesson.path}
            path={lesson.path}
            element={<JoinsLessonPage lessonKey={lesson.key} />}
          />
        ))}
        {JOINS_LESSONS.map((lesson) => (
          <Route
            key={lesson.aliasPath}
            path={lesson.aliasPath}
            element={<Navigate to={lesson.path} replace />}
          />
        ))}
        {SUBQUERIES_LESSONS.map((lesson) => (
          <Route
            key={lesson.path}
            path={lesson.path}
            element={<SubqueriesLessonPage lessonKey={lesson.key} />}
          />
        ))}
        {SUBQUERIES_LESSONS.map((lesson) => (
          <Route
            key={lesson.aliasPath}
            path={lesson.aliasPath}
            element={<Navigate to={lesson.path} replace />}
          />
        ))}
        {DML_LESSONS.map((lesson) => (
          <Route
            key={lesson.path}
            path={lesson.path}
            element={<DmlLessonPage lessonKey={lesson.key} />}
          />
        ))}
        {DML_LESSONS.map((lesson) => (
          <Route
            key={lesson.aliasPath}
            path={lesson.aliasPath}
            element={<Navigate to={lesson.path} replace />}
          />
        ))}
        {DDL_LESSONS.map((lesson) => (
          <Route
            key={lesson.path}
            path={lesson.path}
            element={<DdlLessonPage lessonKey={lesson.key} />}
          />
        ))}
        {DDL_LESSONS.map((lesson) => (
          <Route
            key={lesson.aliasPath}
            path={lesson.aliasPath}
            element={<Navigate to={lesson.path} replace />}
          />
        ))}
        {FUNCTIONS_LESSONS.map((lesson) => (
          <Route
            key={lesson.path}
            path={lesson.path}
            element={<FunctionsLessonPage lessonKey={lesson.key} />}
          />
        ))}
        {FUNCTIONS_LESSONS.map((lesson) => (
          <Route
            key={lesson.aliasPath}
            path={lesson.aliasPath}
            element={<Navigate to={lesson.path} replace />}
          />
        ))}
        {VIEWS_LESSONS.map((lesson) => (
          <Route
            key={lesson.path}
            path={lesson.path}
            element={<ViewsLessonPage lessonKey={lesson.key} />}
          />
        ))}
        {VIEWS_LESSONS.map((lesson) => (
          <Route
            key={lesson.aliasPath}
            path={lesson.aliasPath}
            element={<Navigate to={lesson.path} replace />}
          />
        ))}
        {PROCEDURES_LESSONS.map((lesson) => (
          <Route
            key={lesson.path}
            path={lesson.path}
            element={<ProceduresLessonPage lessonKey={lesson.key} />}
          />
        ))}
        {PROCEDURES_LESSONS.map((lesson) => (
          <Route
            key={lesson.aliasPath}
            path={lesson.aliasPath}
            element={<Navigate to={lesson.path} replace />}
          />
        ))}
        {STORED_FUNCTIONS_LESSONS.map((lesson) => (
          <Route
            key={lesson.path}
            path={lesson.path}
            element={<StoredFunctionsLessonPage lessonKey={lesson.key} />}
          />
        ))}
        {STORED_FUNCTIONS_LESSONS.map((lesson) => (
          <Route
            key={lesson.aliasPath}
            path={lesson.aliasPath}
            element={<Navigate to={lesson.path} replace />}
          />
        ))}
        {TRIGGERS_LESSONS.map((lesson) => (
          <Route
            key={lesson.path}
            path={lesson.path}
            element={<TriggersLessonPage lessonKey={lesson.key} />}
          />
        ))}
        {TRIGGERS_LESSONS.map((lesson) => (
          <Route
            key={lesson.aliasPath}
            path={lesson.aliasPath}
            element={<Navigate to={lesson.path} replace />}
          />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
